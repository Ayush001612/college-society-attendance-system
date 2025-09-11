'use client';
import AdminLayout from '@/app/admin/adminLayout';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/app/components/ui/table';
import {
  Search,
  Filter,
  Download,
  Users,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/firebaseconfig'; // adjust path if needed

import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';


// Page components must not declare props in Next.js App Router

interface Student {
  id: string;
  name: string;
  rollNo: string;
  email: string;
  domain: string;
  isPresent: boolean;
  lastSeen?: string;
  timestamp?: Timestamp;
}

// Accept props without declaring a custom Page props type to keep Next.js happy
export default function AttendanceTable({
  onNavigate,
  onLogout,
  adminUser,
}: {
  onNavigate?: (view: string) => void;
  onLogout?: () => void;
  adminUser?: { id: string; name: string; email: string } | null;
} = {}) {
  const safeOnNavigate = onNavigate ?? (() => {});
  const safeOnLogout = onLogout ?? (() => {});
  const safeAdminUser = adminUser ?? null;

  const [filterDomain, setFilterDomain] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const [students, setStudents] = useState<Student[]>([]);
  const [activeEvent, setActiveEvent] = useState<{
    id: string;
    name?: string;
  } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const domains: string[] = Array.from(
    new Set(
      (students || [])
        .map((s) => s.domain)
        .filter((d): d is string => Boolean(d))
    )
  );

  useEffect(() => {
    // 1) listen for the active event
    const eventQ = query(
      collection(db, 'events'),
      where('status', '==', 'active')
    );
    const unsubEvents = onSnapshot(eventQ, (eventSnap) => {
      if (!eventSnap.empty) {
        const docSnap = eventSnap.docs[0];
        const evt = { id: docSnap.id, ...docSnap.data() } as {
          id: string;
          name?: string;
        };
        setActiveEvent({ id: evt.id, name: evt.name });

        // 2) subscribe to attendance subcollection of active event
        const attRef = collection(db, 'events', evt.id, 'attendance');
        const unsubAtt = onSnapshot(attRef, (attSnap) => {
          const list: Student[] = attSnap.docs.map((d) => {
            const data = d.data() as Record<string, unknown>;

            // Handle timestamp conversion safely
            let timestamp: Date | null = null;
            let lastSeen = '-';
            let ts: Timestamp | undefined = undefined;

            try {
              const rawTimestamp = data.timestamp;
              ts = rawTimestamp as Timestamp | undefined;

              if (rawTimestamp) {
                // Check if it's a Firestore Timestamp object
                if (
                  rawTimestamp &&
                  typeof rawTimestamp === 'object' &&
                  'toDate' in rawTimestamp &&
                  typeof rawTimestamp.toDate === 'function'
                ) {
                  timestamp = rawTimestamp.toDate();
                } else if (
                  rawTimestamp &&
                  typeof rawTimestamp === 'object' &&
                  'seconds' in rawTimestamp &&
                  typeof rawTimestamp.seconds === 'number'
                ) {
                  // Handle if it's a plain object with seconds
                  timestamp = new Date(rawTimestamp.seconds * 1000);
                } else if (typeof rawTimestamp === 'string') {
                  // Handle if it's an ISO string
                  timestamp = new Date(rawTimestamp);
                } else if (rawTimestamp instanceof Date) {
                  // Handle if it's already a Date object
                  timestamp = rawTimestamp;
                }

                if (timestamp && !isNaN(timestamp.getTime())) {
                  lastSeen = timestamp.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                }
              }
            } catch (error) {
              console.warn(
                'Error parsing timestamp:',
                error,
                'Raw timestamp:',
                data.timestamp
              );
              lastSeen = '-';
            }

            return {
              id: d.id,
              name: (data.name as string) || '',
              rollNo: (data.rollNo as string) || d.id,
              email: (data.email as string) || '',
              domain: (data.domain as string) || '',
              isPresent: (data.status as string) === 'present',
              lastSeen,
              timestamp: ts,
            };
          });
          setStudents(list);
        });

        // Cleanup for attendance listener when active event changes
        return () => unsubAtt();
      } else {
        setActiveEvent(null);
        setStudents([]);
      }
    });

    return () => unsubEvents();
  }, []);
  //filter students
  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.rollNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDomain =
      filterDomain === 'all' || student.domain === filterDomain;
    const matchesStatus =
      filterStatus === 'all' ||
      (filterStatus === 'present' && student.isPresent) ||
      (filterStatus === 'absent' && !student.isPresent);

    return matchesSearch && matchesDomain && matchesStatus;
  });

  const presentCount = filteredStudents.filter((s) => s.isPresent).length;
  const totalCount = filteredStudents.length;

  const handleExport = () => {
    if (!activeEvent) {
      alert('No active event set. Please set an active event in Events page.');
      return;
    }
    const rows = filteredStudents.map((s) => ({
      Name: s.name,
      RollNo: s.rollNo,
      Email: s.email || '-',
      Domain: s.domain || '-',
      Status: s.isPresent ? 'Present' : 'Absent',
      Time: s.timestamp
        ? (s.timestamp as Timestamp).toDate().toLocaleString()
        : s.lastSeen || '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance');

    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/octet-stream' });

    const fileName = `${activeEvent.name || 'event'}_attendance_${
      new Date().toISOString().split('T')[0]
    }.xlsx`;
    saveAs(blob, fileName);
  };

  return (
    <AdminLayout
      currentView='attendance-table'
      onNavigate={safeOnNavigate}
      onLogout={safeOnLogout}
      adminUser={safeAdminUser}
    >
      <div className='p-6'>
        {/* Header */}
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-foreground mb-2'>
            Student Management
          </h1>
          <p className='text-muted-foreground'>
            View and manage student attendance records
          </p>
        </div>
        {/* Stats Cards */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-8'>
          <Card className='border-0 shadow-sm'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-muted-foreground mb-1'>
                    Total Students
                  </p>
                  <p className='text-2xl font-bold text-foreground'>
                    {totalCount}
                  </p>
                </div>
                <Users className='h-8 w-8 text-blue-600' />
              </div>
            </CardContent>
          </Card>

          <Card className='border-0 shadow-sm'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-muted-foreground mb-1'>
                    Present Today
                  </p>
                  <p className='text-2xl font-bold text-foreground'>
                    {presentCount}
                  </p>
                </div>
                <CheckCircle className='h-8 w-8 text-green-600' />
              </div>
            </CardContent>
          </Card>

          <Card className='border-0 shadow-sm'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-muted-foreground mb-1'>
                    Attendance Rate
                  </p>
                  <p className='text-2xl font-bold text-foreground'>
                    {totalCount > 0
                      ? Math.round((presentCount / totalCount) * 100)
                      : 0}
                    %
                  </p>
                </div>
                <XCircle className='h-8 w-8 text-purple-600' />
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Filters and Search */}
        <Card className='border-0 shadow-sm mb-6'>
          <CardHeader>
            <CardTitle className='flex items-center justify-between'>
              <span>Student List</span>
              <Button
                onClick={handleExport}
                variant='outline'
                size='sm'
                disabled={!activeEvent}
              >
                <Download className='h-4 w-4 mr-2' />
                Export CSV
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='flex flex-col md:flex-row gap-4 mb-6'>
              <div className='relative flex-1'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground' />
                <Input
                  placeholder='Search by name, roll number, or email...'
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className='pl-10'
                />
              </div>

              <Select value={filterDomain} onValueChange={setFilterDomain}>
                <SelectTrigger className='w-full md:w-48'>
                  <Filter className='h-4 w-4 mr-2' />
                  <SelectValue placeholder='Filter by domain' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All Domains</SelectItem>
                  {domains.map((domain) => (
                    <SelectItem key={domain} value={domain}>
                      {domain}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className='w-full md:w-40'>
                  <SelectValue placeholder='Filter by status' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All Status</SelectItem>
                  <SelectItem value='present'>Present</SelectItem>
                  <SelectItem value='absent'>Absent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Table */}
            <div className='rounded-lg border'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Roll No</TableHead>
                    <TableHead className='hidden md:table-cell'>
                      Email
                    </TableHead>
                    <TableHead>Domain</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className='hidden sm:table-cell'>
                      Last Seen
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className='font-medium'>
                        {student.name}
                      </TableCell>
                      <TableCell className='font-mono'>
                        {student.rollNo}
                      </TableCell>
                      <TableCell className='hidden md:table-cell text-muted-foreground'>
                        {student.email}
                      </TableCell>
                      <TableCell>
                        <Badge variant='outline' className='text-xs'>
                          {student.domain}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            student.isPresent ? 'default' : 'destructive'
                          }
                          className={
                            student.isPresent
                              ? 'bg-green-100 text-green-800 hover:bg-green-100'
                              : ''
                          }
                        >
                          {student.isPresent ? 'Present' : 'Absent'}
                        </Badge>
                      </TableCell>
                      <TableCell className='hidden sm:table-cell text-sm text-muted-foreground'>
                        {student.lastSeen || '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {filteredStudents.length === 0 && (
              <div className='text-center py-8 text-muted-foreground'>
                No students found matching your filters.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
