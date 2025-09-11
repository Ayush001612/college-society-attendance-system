'use client';
import AdminLayout from '@/app/admin/adminLayout';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/app/components/ui/card';
import {
  Users,
  UserCheck,
  Calendar,
  TrendingUp,
  Clock,
  MapPin,
  QrCode,
  FileText,
} from 'lucide-react';
import { Progress } from '@/app/components/ui/progress';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { db } from '@/firebaseconfig';
import { useEffect } from 'react';
import { useState } from 'react';

interface Event {
  id: string;
  name: string;
  attendees: number;
  date: string;
  time: string;
  location: string;
}

interface DomainStat {
  domain: string;
  count: number;
  percentage: number;
}

interface TodayStats {
  attendenceRate: number;
  upcomingEvents: number;
  presentToday: number;
  totalMembers: number;
}
interface AdminDashboardProps {
  onNavigate: (view: string) => void;
  onLogout: () => void;
  adminUser: { id: string; name: string; email: string } | null;
}
export default function AdminDashboard({
  onNavigate,
  onLogout,
  adminUser,
}: AdminDashboardProps) {
  const [todayStats, setTodayStats] = useState<TodayStats>({
    attendenceRate: 0,
    upcomingEvents: 0,
    presentToday: 0,
    totalMembers: 0,
  });
  const [recentEvents, setRecentEvents] = useState<Event[]>([]);
  const [domainStats, setDomainStats] = useState<DomainStat[]>([]);

  useEffect(() => {
    //realtime today stats

    const unsubTodayStats = onSnapshot(
      doc(db, 'todayStats', 'stats'),
      (docSnap) => {
        if (docSnap.exists()) setTodayStats(docSnap.data() as TodayStats);
      }
    );
    //  Realtime events
    const unsubEvents = onSnapshot(collection(db, 'events'), (snapshot) => {
      const eventsData = snapshot.docs.map((doc) => {
        const data = doc.data();

        // convert all Firestore Timestamps into JS Dates
        const convertedData: Record<string, unknown> = {};
        for (const key in data) {
          const value = data[key];
          if (value?.toDate) {
            convertedData[key] = value.toDate(); // Firestore Timestamp -> Date
          } else if (value?.seconds) {
            convertedData[key] = new Date(
              value.seconds * 1000 + value.nanoseconds / 1e6
            );
          } else {
            convertedData[key] = value;
          }
        }

        return {
          ...convertedData,
          id: doc.id,
        } as Event;
      });

      setRecentEvents(eventsData as Event[]);
    });

    //  Realtime domains
    const unsubDomains = onSnapshot(collection(db, 'domains'), (snapshot) => {
      const domainsData = snapshot.docs.map((doc) => {
        const data = doc.data() as DomainStat;
        return {
          ...data, // keep count and percentage from Firestore
          domain: doc.id, // add the document ID as domain
        };
      });
      setDomainStats(domainsData);
    });
    return () => {
      unsubTodayStats();
      unsubEvents();
      unsubDomains();
    };
  }, []);

  if (!todayStats) return <p className='p-6'>Loading dashboard...</p>;

  return (
    <AdminLayout
      currentView='admin-dashboard'
      onNavigate={onNavigate}
      onLogout={onLogout}
      adminUser={adminUser}
    >
      <div className='p-6'>
        {/*Header */}
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-foreground mb-2'>Dashboard</h1>
          <p className='text-muted-foreground'>
            Welcome back, {adminUser?.name}. Here&apos;s what&apos;s happening
            today.
          </p>
        </div>
        {/* Stats Cards */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8'>
          <Card className='border-0 shadow-sm'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-muted-foreground mb-1'>
                    Total Members
                  </p>
                  <p className='text-2xl font-bold text-foreground'>
                    {todayStats.totalMembers}
                  </p>
                </div>
                <div className='w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center'>
                  <Users className='h-6 w-6 text-blue-600' />
                </div>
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
                    {todayStats.presentToday}
                  </p>
                </div>
                <div className='w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center'>
                  <UserCheck className='h-6 w-6 text-green-600' />
                </div>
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
                    {todayStats.attendenceRate}%
                  </p>
                </div>
                <div className='w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center'>
                  <TrendingUp className='h-6 w-6 text-purple-600' />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className='border-0 shadow-sm'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-muted-foreground mb-1'>
                    Upcoming Events
                  </p>
                  <p className='text-2xl font-bold text-foreground'>
                    {todayStats.upcomingEvents}
                  </p>
                </div>
                <div className='w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center'>
                  <Calendar className='h-6 w-6 text-orange-600' />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className='grid grid-cols-1 lg:grid-cols-2 gap-8'>
          {/*Recent Events */}
          <Card className='border-0 shadow-sm'>
            <CardHeader>
              <CardTitle className='flex items-center space-x-2'>
                <Calendar className='h-5 w-5 text-primary' />
                <span>Upcoming Events</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className='space-y-4'>
                {recentEvents.map((event) => (
                  <div key={event.id} className='p-4 bg-muted/50 rounded-lg'>
                    <div className='flex justify-between items-start mb-2'>
                      <h4 className='font-medium'>{event.name}</h4>
                      <span className='text-sm text-muted-foreground'>
                        {event.attendees} attending
                      </span>
                    </div>
                    <div className='flex items-center space-x-4 text-sm text-muted-foreground'>
                      <div className='flex items-center space-x-1'>
                        <Clock className='h-3 w-3' />
                        <span>
                          {event.date} at {event.time}
                        </span>
                      </div>
                      <div className='flex items-center space-x-1'>
                        <MapPin className='h-3 w-3' />
                        <span>{event.location}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          {/* Domain Participation */}
          <Card className='border-0 shadow-sm'>
            <CardHeader>
              <CardTitle className='flex items-center space-x-2'>
                <TrendingUp className='h-5 w-5 text-primary' />
                <span>Domain Participation</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className='space-y-6'>
                {domainStats.map((stat) => (
                  <div key={stat.domain}>
                    <div className='flex justify-between items-center mb-2'>
                      <span className='font-medium'>{stat.domain}</span>
                      <div className='text-sm text-muted-foreground'>
                        <span className='font-medium'>{stat.count}</span>{' '}
                        members • {stat.percentage}% active
                      </div>
                    </div>
                    <Progress value={stat.percentage} className='h-2' />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        <div className='mt-8'>
          <h3 className='font-semibold mb-4'>Quick Actions</h3>
          <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
            <Card
              className='border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow'
              onClick={() => onNavigate('attendance-table')}
            >
              <CardContent className='p-6 text-center'>
                <Users className='h-8 w-8 text-primary mx-auto mb-2' />
                <p className='font-medium'>View Students</p>
              </CardContent>
            </Card>

            <Card
              className='border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow'
              onClick={() => onNavigate('qr-scanner')}
            >
              <CardContent className='p-6 text-center'>
                <QrCode className='h-8 w-8 text-primary mx-auto mb-2' />
                <p className='font-medium'>Scan QR</p>
              </CardContent>
            </Card>

            <Card
              className='border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow'
              onClick={() => onNavigate('event-management')}
            >
              <CardContent className='p-6 text-center'>
                <Calendar className='h-8 w-8 text-primary mx-auto mb-2' />
                <p className='font-medium'>Create Event</p>
              </CardContent>
            </Card>

            <Card
              className='border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow'
              onClick={() => onNavigate('attendance-records')}
            >
              <CardContent className='p-6 text-center'>
                <FileText className='h-8 w-8 text-primary mx-auto mb-2' />
                <p className='font-medium'>View Records</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
