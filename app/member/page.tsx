'use client'
import { Button } from '@/app/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import {
  ArrowLeft,
  Download,
  Share2,
  QrCode as QrCodeIcon,
  CheckCircle,
  Users,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/app/components/ui/alert';
import { useState } from 'react';
import QRCode from 'qrcode';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { db } from '@/firebaseconfig'; // make sure you have firebase.ts config
import { doc, setDoc } from 'firebase/firestore';

interface MemberData {
  name: string;
  rollNo: string;
  email: string;
  domain: string;
}

export default function MembersRegistration() {
  const domains = [
    'Personality Development',
    'Content Writing',
    'Creative Arts',
    'Photography',
    'Editing',
    'Graphic Designing',
  ];

  const [formData, setFormData] = useState<MemberData>({
    name: '',
    rollNo: '',
    email: '',
    domain: '',
  });

  const handleInputChange = (field: keyof MemberData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const [qrCode, setQrCode] = useState<string>('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isGeneratingQR, setIsGeneratingQR] = useState(false);


  const router = useRouter();

  

  const handleDownload = () => {
    if (!qrCode) {
      return;
    }
    const link = document.createElement('a');
    link.href = qrCode; // Base64 QR code
    link.download = `${formData.name || 'qr-code'}.png`; // file name
    link.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.rollNo || !formData.email || !formData.domain) return;
    setIsGeneratingQR(true);
    const memberId = `IMP${Date.now()}`;  // unique ID
  const memberData = {
    ...formData,
    id: memberId,
    joinDate: new Date().toISOString(),
  };
  try {
    // ✅ Save member in Firestore
    await setDoc(doc(db, "students", formData.rollNo), memberData);

    // ✅ Generate QR with rollNo (scanner will use rollNo to find student)
    const qrUrl = await QRCode.toDataURL(formData.rollNo);
    setQrCode(qrUrl);

    setIsSubmitted(true);
  } catch (err) {
    console.error("Error saving student:", err);
  } finally {
    setIsGeneratingQR(false);
  }
};

  const handleShare = async () => {
    if (!qrCode) return;

    // ✅ Check if Web Share API is supported
    if (navigator.share) {
      try {
        // Convert base64 QR to blob (file object)
        const response = await fetch(qrCode);
        const blob = await response.blob();
        const file = new File([blob], 'qrcode.png', { type: 'image/png' });

        // Share with native share sheet
        await navigator.share({
          title: 'My QR Code',
          text: 'Scan this QR code!',
          files: [file], // share as image
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      // ❌ Fallback: just download
      const link = document.createElement('a');
      link.href = qrCode;
      link.download = 'qrcode.png';
      link.click();
    }
  };

  if (isSubmitted) {
    return (
      <div className='min-h-screen bg-gradient-to-br from-blue-50 to-purple-50'>
        <header className='bg-white/80 backdrop-blur-sm border-b border-border'>
          <div className='container mx-auto px-4 py-4'>
            <div className='flex items-center space-x-3'>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => router.push('/')}
                className='flex items-center space-x-2'
              >
                <ArrowLeft className='h-4 w-4' />
                <span>Back to Home</span>
              </Button>
              <div className='flex items-center space-x-2'>
                <Users className='h-6 w-6 text-primary' />
                <span className='font-semibold'>The Impeccables</span>
              </div>
            </div>
          </div>
        </header>

        <div className='container mx-auto px-4 py-16 max-w-2xl'>
          <div className='text-center mb-8'>
            <div className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4'>
              <CheckCircle className='h-8 w-8 text-green-600' />
            </div>
            <h1 className='text-3xl font-bold text-foreground mb-2'>
              Welcome to The Impeccables!
            </h1>
            <p className='text-muted-foreground'>
              Your registration is complete. Here&apos;s your permanent QR code
              for attendance.
            </p>
          </div>
          <Card className='shadow-xl border-0 bg-white/90 backdrop-blur-sm'>
            <CardContent className='p-8'>
              <div className='text-center mb-6'>
                <div className='w-48 h-48 mx-auto mb-4 border-2 border-border rounded-lg p-4 bg-white'>
                  {isGeneratingQR ? (
                    <div className='flex items-center justify-center h-full'>
                      <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary'></div>
                    </div>
                  ) : (
                    <Image
                      src={qrCode}
                      width={200}
                      height={200}
                      alt='Member QR Code'
                      className='w-full h-full object-contain'
                    />
                  )}
                </div>
                <h3 className='font-semibold text-lg mb-1'>{formData.name}</h3>
                <p className='text-muted-foreground'>{formData.rollNo}</p>
                <p className='text-sm text-muted-foreground'>
                  {formData.domain}
                </p>
              </div>

              <Alert className='mb-6'>
                <QrCodeIcon className='h-4 w-4' />
                <AlertDescription>
                  Save this QR code! Present it at events for quick attendance
                  marking. You can download or share it using the buttons below.
                </AlertDescription>
              </Alert>
              <div className='flex space-x-4'>
                <Button
                  onClick={handleDownload}
                  className='flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'
                >
                  <Download className='h-4 w-4 mr-2' />
                  Download QR Code
                </Button>
                <Button
                  variant='outline'
                  onClick={handleShare}
                  className='flex-1'
                >
                  <Share2 className='h-4 w-4 mr-2' />
                  Share
                </Button>
              </div>
            </CardContent>
          </Card>
         
          <div className='mt-8 text-center'>
            <p className='text-sm text-muted-foreground mb-4'>
              Keep your QR code safe and accessible.You&apos;ll need it for all
              future events!
            </p>
            <Button variant='ghost' onClick={() => router.push('/')}>
              Return to Homepage
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gradient-to-br from-blue-50 to-purple-50'>
      <header className='bg-white/80 backdrop-blur-sm border-b border-border'>
        <div className='container mx-auto px-4 py-4'>
          <div className='flex items-center space-x-3'>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => router.push('/')}
              className='flex items-center space-x-2'
            >
              <ArrowLeft className='h-4 w-4' />
              <span>Back</span>
            </Button>
            <div className='flex items-center space-x-2'>
              <Users className='h-6 w-6 text-primary' />
              <span className='font-semibold'>The Impeccables</span>
            </div>
          </div>
        </div>
      </header>
      <div className='container mx-auto px-4 py-16 max-w-lg'>
        <div className='text-center mb-8'>
        <h1 className="text-3xl font-bold text-foreground mb-2">Join Our Society</h1>
          <p className="text-muted-foreground">
            Fill in your details to get your permanent member QR code
          </p>
        </div>
        <Card className='shadow-xl border-0 bg-white/90 backdrop-blur-sm'>
        <CardHeader>
        <CardTitle className="text-center">Member Registration</CardTitle>
        </CardHeader>
        <CardContent>
            <form onSubmit={handleSubmit} className='space-y-6'>
            <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rollNo">Roll Number</Label>
                <Input
                  id="rollNo"
                  type="text"
                  value={formData.rollNo}
                  onChange={(e) => handleInputChange('rollNo', e.target.value)}
                  placeholder="e.g., CSE21001"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="your.email@college.edu"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="domain">Preferred Domain</Label>
                <Select value={formData.domain} onValueChange={(value) => handleInputChange('domain', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your area of interest" />
                  </SelectTrigger>
                  <SelectContent>
                    {domains.map((domain) => (
                      <SelectItem key={domain} value={domain}>
                        {domain}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                size="lg"
              >
                Generate My QR Code
              </Button>
            </form>
        </CardContent>
        </Card>
      </div>
    </div>
  );
}
