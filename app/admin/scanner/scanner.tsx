'use client';
import {
  doc,
  getDoc,
  collection,
  addDoc,
  query,
  where,
  getDocs,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/firebaseconfig';
import { useState, useEffect, useCallback, useRef } from 'react';
import AdminLayout from '@/app/admin/adminLayout';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import {
  QrCode,
  Camera,
  CheckCircle,
  XCircle,
  User,
  Clock,
  MapPin,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/app/components/ui/alert';
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library';

interface QRScannerProps {
  onNavigate: (view: string) => void;
  onLogout: () => void;
  adminUser: { id: string; name: string; email: string } | null;
}

interface Student {
  name: string;
  rollNo: string;
  domain: string;
}

interface ScanResult {
  id: string;
  name: string;
  rollNo: string;
  domain: string;
  timestamp: string;
  status: 'success' | 'error' | 'duplicate';
  message: string;
}

export default function QRScanner({
  onNavigate,
  onLogout,
  adminUser,
}: QRScannerProps) {
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scanningIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const codeReader = useRef<BrowserMultiFormatReader | null>(null);

  const [currentEvent, setCurrentEvent] = useState<{
    id: string;
    name: string;
    date: string;
    time: string;
    location: string;
  } | null>(null);

  const handleScan = useCallback(
    async (data: { text: string } | null) => {
      if (!data) return; // nothing scanned yet

      const scannedId = data.text.trim(); // QR code content = studentId

      try {
        // Step 1: Check student in Firestore
        const studentRef = doc(db, 'students', scannedId);
        const studentSnap = await getDoc(studentRef);

        if (!currentEvent?.id) {
          setScanResults((prev) => [
            {
              id: Date.now().toString(),
              name: 'Unknown',
              rollNo: 'N/A',
              domain: 'N/A',
              timestamp: new Date().toLocaleTimeString(),
              status: 'error',
              message: 'Student not found in database',
            },
            ...prev,
          ]);
          return;
        }

        const activeEventId = currentEvent.id;

        if (!studentSnap.exists()) {
          setScanResults((prev) => [
            {
              id: Date.now().toString(),
              name: 'Unknown',
              rollNo: 'N/A',
              domain: 'N/A',
              timestamp: new Date().toLocaleTimeString(),
              status: 'error',
              message: 'Student not found in database',
            },
            ...prev,
          ]);
          return;
        }

        const student = studentSnap.data() as Student;

        // Step 2: Check if already marked in attendance
        const attendanceRef = collection(
          db,
          'events',
          activeEventId,
          'attendance'
        );
        const q = query(attendanceRef, where('rollNo', '==', student.rollNo));
        const querySnapshot = await getDocs(q);

        let status: 'success' | 'error' | 'duplicate', message: string;
        if (!querySnapshot.empty) {
          status = 'duplicate';
          message = 'Student already marked present for this event';
        } else {
          await addDoc(attendanceRef, {
            rollNo: student.rollNo,
            name: student.name,
            domain: student.domain,
            timestamp: serverTimestamp(),
            status: 'present',
          });

          // Update event attendee count
          const eventRef = doc(db, 'events', activeEventId);
          const eventSnap = await getDoc(eventRef);
          if (eventSnap.exists()) {
            const currentAttendees = eventSnap.data().attendees || 0;
            await updateDoc(eventRef, {
              attendees: currentAttendees + 1,
            });
          }

          status = 'success';
          message = 'Attendance marked successfully';
        }

        // Step 3: Update UI
        const result: ScanResult = {
          id: Date.now().toString(),
          name: student.name,
          rollNo: student.rollNo,
          domain: student.domain,
          timestamp: new Date().toLocaleTimeString(),
          status,
          message,
        };

        setScanResults((prev) => [result, ...prev]);
      } catch (err) {
        console.error(err);
        setScanResults((prev) => [
          {
            id: Date.now().toString(),
            name: 'Unknown',
            rollNo: 'N/A',
            domain: 'N/A',
            timestamp: new Date().toLocaleTimeString(),
            status: 'error',
            message: 'Error scanning student',
          },
          ...prev,
        ]);
      }
    },
    [currentEvent]
  );

  const startScanner = async () => {
    try {
      const isSecure =
        window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1';

      if (!isSecure) {
        setScannerError(
          'Camera access requires HTTPS. Please use https://localhost:3000 or deploy to a secure domain.'
        );
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setScannerError('Camera access is not supported in this browser.');
        return;
      }

      // Initialize reader if not already
      if (!codeReader.current) {
        codeReader.current = new BrowserMultiFormatReader();
      }

      setIsScannerActive(true);
      setScannerError(null);

      // Start scanning directly from the video element
      codeReader.current.decodeFromVideoDevice(
        null, // auto-select camera
        videoRef.current!,
        (result, err) => {
          if (result) {
            console.log('QR Code detected:', result.getText());
            handleScan({ text: result.getText() });

            // Optional: stop scanning immediately after success
            // stopScanner();
          }
          if (err && !(err instanceof NotFoundException)) {
            console.error('Decode error:', err);
          }
        }
      );
    } catch (error: unknown) {
      console.error('Camera setup failed:', error);

      let errorMessage = 'Camera access failed. ';
      const err = error as { name?: string; message?: string };
      if (err?.name === 'NotAllowedError') {
        errorMessage += 'Please allow camera access in your browser settings.';
      } else if (err?.name === 'NotFoundError') {
        errorMessage += 'No camera found on this device.';
      } else if (err?.name === 'NotReadableError') {
        errorMessage += 'Camera is already in use by another application.';
      } else {
        errorMessage += err?.message || 'Unknown error.';
      }

      setScannerError(errorMessage);
    }
  };

  const startQRScanning = useCallback(() => {
    if (!videoRef.current || !codeReader.current) return;

    const scanFrame = () => {
      if (!videoRef.current || !canvasRef.current || !codeReader.current)
        return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      if (!context) return;

      // Set canvas size to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Draw current video frame to canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      try {
        // Convert canvas to image data URL and create image element
        const imageDataUrl = canvas.toDataURL('image/png');
        const img = new Image();
        img.onload = () => {
          codeReader.current
            ?.decodeFromImage(img)
            .then((result: { getText: () => string }) => {
              if (result) {
                console.log('QR Code detected:', result.getText());
                handleScan({ text: result.getText() });
              }
            })
            .catch(() => {
              // No QR code found in this frame, continue scanning
            });
        };
        img.src = imageDataUrl;
      } catch {
        // Continue scanning on error
      }

      // Continue scanning if still active
      if (isScannerActive) {
        scanningIntervalRef.current = setTimeout(scanFrame, 100); // Scan every 100ms
      }
    };

    // Start scanning
    scanFrame();
  }, [isScannerActive, handleScan]);

  const stopScanner = useCallback(() => {
    if (codeReader.current) {
      codeReader.current.reset(); // stops the video stream + scanning
    }
    setIsScannerActive(false);
    setScannerError(null);
  }, []);

  const simulateManualEntry = async () => {
    const activeEventId = currentEvent?.id;
    if (!activeEventId) {
      setScanResults((prev) => [
        {
          id: Date.now().toString(),
          name: 'Unknown',
          rollNo: 'N/A',
          domain: 'N/A',
          timestamp: new Date().toLocaleTimeString(),
          status: 'error',
          message: 'No active event to mark attendance',
        },
        ...prev,
      ]);
      return;
    }
    const manualStudent = {
      name: 'Rahul Kumar',
      rollNo: 'ME21023',
      domain: 'Drama',
    };
    if (activeEventId) {
      await addDoc(collection(db, 'events', activeEventId, 'attendance'), {
        rollNo: manualStudent.rollNo,
        name: manualStudent.name,
        domain: manualStudent.domain,
        status: 'present',
        timestamp: serverTimestamp(),
      });

      // Update event attendee count
      const eventRef = doc(db, 'events', activeEventId);
      const eventSnap = await getDoc(eventRef);
      if (eventSnap.exists()) {
        const currentAttendees = eventSnap.data().attendees || 0;
        await updateDoc(eventRef, {
          attendees: currentAttendees + 1,
        });
      }
    }

    const result: ScanResult = {
      id: Date.now().toString(),
      ...manualStudent,
      timestamp: new Date().toLocaleTimeString(),
      status: 'success',
      message: 'Manual entry - attendance marked',
    };

    setScanResults((prev) => [result, ...prev]);
  };

  const todayStats = {
    totalScanned: scanResults.length,
    successful: scanResults.filter((r) => r.status === 'success').length,
    duplicates: scanResults.filter((r) => r.status === 'duplicate').length,
  };

  useEffect(() => {
    const q = query(collection(db, 'events'), where('status', '==', 'active'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const docSnap = snapshot.docs[0];
        const eventdata = docSnap.data();
        setCurrentEvent({
          name: eventdata.name || 'Unknown Event',
          date: eventdata.date || 'Unknown Date',
          time: eventdata.time || 'Unknown Time',
          location: eventdata.location || 'Unknown Location',
          //id can be used in attendence
          id: docSnap.id,
        });
      } else {
        setCurrentEvent(null);
      }
    });

    return () => unsubscribe(); // cleanup listener on unmount
  }, []);

  // Cleanup scanner when component unmounts or when navigating away
  useEffect(() => {
    return () => {
      // Stop QR scanning
      if (scanningIntervalRef.current) {
        clearTimeout(scanningIntervalRef.current);
        scanningIntervalRef.current = null;
      }

      // Stop camera stream on unmount
      if (cameraStream) {
        cameraStream.getTracks().forEach((track: MediaStreamTrack) => {
          track.stop();
        });
        setCameraStream(null);
      }
      setIsScannerActive(false);
      setScannerError(null);
    };
  }, [cameraStream]);

  // Start QR scanning when video is ready
  useEffect(() => {
    if (isScannerActive && videoRef.current && cameraStream) {
      const video = videoRef.current;
      const handleCanPlay = () => {
        if (video.readyState >= 2) {
          // HAVE_CURRENT_DATA
          startQRScanning();
        }
      };

      video.addEventListener('canplay', handleCanPlay);

      return () => {
        video.removeEventListener('canplay', handleCanPlay);
      };
    }
  }, [isScannerActive, cameraStream, startQRScanning]);

  // Stop scanner when navigating away from QR scanner page
  useEffect(() => {
    const handleBeforeUnload = () => {
      stopScanner();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      stopScanner();
    };
  }, [stopScanner]);

  return (
    <AdminLayout
      currentView='qr-scanner'
      onNavigate={onNavigate}
      onLogout={onLogout}
      adminUser={adminUser}
    >
      <div className='p-6'>
        {/* Header */}
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-foreground mb-2'>
            QR Code Scanner
          </h1>
          <p className='text-muted-foreground'>
            Scan student QR codes to mark attendance for events
          </p>
        </div>

        {/* Current Event Info */}
        <Card className='border-0 shadow-sm mb-8 bg-gradient-to-r from-blue-50 to-purple-50'>
          <CardContent className='p-6'>
            <div className='flex items-center justify-between'>
              <div>
                <h3 className='font-semibold text-lg mb-2'>
                  {currentEvent?.name || 'Loading event...'}
                </h3>
                <div className='flex items-center space-x-4 text-sm text-muted-foreground'>
                  <div className='flex items-center space-x-1'>
                    <Clock className='h-4 w-4' />
                    <span>
                      {currentEvent
                        ? `${currentEvent.date} at ${currentEvent.time}`
                        : 'Loading...'}
                    </span>
                  </div>
                  <div className='flex items-center space-x-1'>
                    <MapPin className='h-4 w-4' />
                    <span>{currentEvent?.location || 'Loading...'}</span>
                  </div>
                </div>
              </div>
              <div className='text-right'>
                <p className='text-sm text-muted-foreground'>Event Status</p>
                <Badge
                  className={
                    currentEvent
                      ? 'bg-green-100 text-green-800 hover:bg-green-100'
                      : 'bg-orange-100 text-orange-800 hover:bg-orange-100'
                  }
                >
                  {currentEvent ? 'Active Event Loaded' : 'No Active Event'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className='grid grid-cols-1 lg:grid-cols-2 gap-8'>
          {/* Scanner Interface */}
          <div>
            <Card className='border-0 shadow-sm mb-6'>
              <CardHeader>
                <CardTitle className='flex items-center space-x-2'>
                  <Camera className='h-5 w-5 text-primary' />
                  <span>Scanner</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className='text-center'>
                  {/* Real Camera Scanner */}
                  <div className='w-full h-64 rounded-lg mb-6 overflow-hidden border-2 border-dashed border-gray-300'>
                    {!isScannerActive ? (
                      <div className='w-full h-full flex flex-col items-center justify-center bg-gray-100'>
                        <Camera className='h-12 w-12 text-gray-400 mb-4' />
                        <p className='text-gray-600 mb-2'>Camera Scanner</p>
                        <p className='text-sm text-gray-500 text-center px-4 mb-4'>
                          Click &quot;Start Scanner&quot; to begin scanning QR
                          codes
                        </p>
                        <Button
                          onClick={startScanner}
                          className='bg-blue-600 hover:bg-blue-700'
                          size='sm'
                        >
                          Start Scanner
                        </Button>
                      </div>
                    ) : scannerError ? (
                      <div className='w-full h-full flex flex-col items-center justify-center bg-red-50'>
                        <Camera className='h-12 w-12 text-red-400 mb-4' />
                        <p className='text-red-600 mb-2'>Camera Error</p>
                        <p className='text-sm text-red-500 text-center px-4 mb-4'>
                          {scannerError}
                        </p>
                        <div className='flex gap-2'>
                          <Button
                            onClick={startScanner}
                            className='bg-blue-600 hover:bg-blue-700'
                            size='sm'
                          >
                            Retry
                          </Button>
                          <Button
                            onClick={() => {
                              setScannerError(null);
                              setIsScannerActive(false);
                            }}
                            variant='outline'
                            size='sm'
                          >
                            Clear Error
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className='relative w-full h-full bg-gray-900 rounded-lg overflow-hidden'>
                        {cameraStream ? (
                          <>
                            <>
                              <video
                                ref={videoRef}
                                className='w-full h-full object-cover'
                                autoPlay
                                playsInline
                                muted
                              />
                              <canvas
                                ref={canvasRef}
                                className='hidden'
                                style={{ display: 'none' }}
                              />
                            </>
                          </>
                        ) : (
                          <div className='w-full h-full flex flex-col items-center justify-center'>
                            <Camera className='h-16 w-16 text-white mb-4' />
                            <p className='text-white text-lg mb-2'>
                              Camera Active
                            </p>
                            <p className='text-gray-300 text-sm text-center px-4 mb-4'>
                              Point your camera at a QR code to scan
                            </p>
                            <div className='w-48 h-48 border-2 border-white border-dashed rounded-lg flex items-center justify-center mb-4'>
                              <QrCode className='h-12 w-12 text-white opacity-50' />
                            </div>
                          </div>
                        )}
                        <Button
                          onClick={stopScanner}
                          className='absolute top-2 right-2 bg-red-600 hover:bg-red-700'
                          size='sm'
                        >
                          Stop Scanner
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Keep Manual Entry button for fallback */}
                  <div className='space-y-3'>
                    <Button
                      variant='outline'
                      onClick={simulateManualEntry}
                      className='w-full'
                    >
                      Manual Entry (Demo)
                    </Button>

                    {scannerError && (
                      <div className='text-xs text-gray-500 text-center space-y-2'>
                        <p>
                          💡 <strong>Tip:</strong> For camera access, try:
                        </p>
                        <p>1. Use Chrome/Edge browser</p>
                        <p>2. Allow camera permissions when prompted</p>
                        <p>3. Use https://localhost:3000 instead of http://</p>
                        <p>4. Check browser camera settings</p>
                        <Button
                          onClick={() => {
                            setScannerError(null);
                            setIsScannerActive(false);
                          }}
                          variant='outline'
                          size='sm'
                          className='mt-2'
                        >
                          Reset & Try Again
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className='grid grid-cols-3 gap-4'>
              <Card className='border-0 shadow-sm'>
                <CardContent className='p-4 text-center'>
                  <p className='text-2xl font-bold text-foreground'>
                    {todayStats.totalScanned}
                  </p>
                  <p className='text-sm text-muted-foreground'>Total Scans</p>
                </CardContent>
              </Card>

              <Card className='border-0 shadow-sm'>
                <CardContent className='p-4 text-center'>
                  <p className='text-2xl font-bold text-green-600'>
                    {todayStats.successful}
                  </p>
                  <p className='text-sm text-muted-foreground'>Successful</p>
                </CardContent>
              </Card>

              <Card className='border-0 shadow-sm'>
                <CardContent className='p-4 text-center'>
                  <p className='text-2xl font-bold text-orange-600'>
                    {todayStats.duplicates}
                  </p>
                  <p className='text-sm text-muted-foreground'>Duplicates</p>
                </CardContent>
              </Card>
            </div>
          </div>
          <div>
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center justify-between'>
                  <span>Recent Scans</span>
                  <Badge variant='outline'>{scanResults.length} total</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className='space-y-4 max-h-96 overflow-y-auto'>
                  {scanResults.length === 0 ? (
                    <div className='text-center py-8 text-muted-foreground'>
                      <QrCode className='h-12 w-12 mx-auto mb-4 opacity-50' />
                      <p>No scans yet</p>
                      <p className='text-sm'>
                        Start scanning QR codes to see results here
                      </p>
                    </div>
                  ) : (
                    scanResults.map((result) => (
                      <div
                        key={result.id}
                        className='p-4 border rounded-lg bg-white shadow-sm'
                      >
                        <div className='flex items-start justify-between mb-2'>
                          <div className='flex items-center space-x-2'>
                            <User className='h-4 w-4 text-muted-foreground' />
                            <span className='font-medium'>{result.name}</span>
                          </div>
                          <div className='flex items-center space-x-2'>
                            {result.status === 'success' ? (
                              <CheckCircle className='h-4 w-4 text-green-600' />
                            ) : result.status === 'duplicate' ? (
                              <XCircle className='h-4 w-4 text-orange-600' />
                            ) : (
                              <XCircle className='h-4 w-4 text-red-600' />
                            )}
                            <Badge
                              variant={
                                result.status === 'success'
                                  ? 'default'
                                  : 'destructive'
                              }
                              className={
                                result.status === 'success'
                                  ? 'bg-green-100 text-green-800 hover:bg-green-100'
                                  : result.status === 'duplicate'
                                  ? 'bg-orange-100 text-orange-800 hover:bg-orange-100'
                                  : ''
                              }
                            >
                              {result.status === 'duplicate'
                                ? 'Duplicate'
                                : result.status}
                            </Badge>
                          </div>
                        </div>

                        <div className='text-sm text-muted-foreground mb-2'>
                          <p>Roll No: {result.rollNo}</p>
                          <p>Domain: {result.domain}</p>
                          <p>Time: {result.timestamp}</p>
                        </div>

                        <Alert
                          className={`${
                            result.status === 'success'
                              ? 'border-green-200 bg-green-50'
                              : result.status === 'duplicate'
                              ? 'border-orange-200 bg-orange-50'
                              : 'border-red-200 bg-red-50'
                          }`}
                        >
                          <AlertDescription
                            className={`${
                              result.status === 'success'
                                ? 'text-green-700'
                                : result.status === 'duplicate'
                                ? 'text-orange-700'
                                : 'text-red-700'
                            }`}
                          >
                            {result.message}
                          </AlertDescription>
                        </Alert>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
