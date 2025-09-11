'use client';
import { Users, Calendar, QrCode, Shield } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent } from '@/app/components/ui/card';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  return (
    <div className='min-h-screen bg-gradient-to-br from-blue-50 to-purple-50'>
      <header className='bg-white/80 backdrop-blur-sm border-b border-border'>
        <div className='container mx-auto px-4 py-4'>
          <div className='flex item-center justify-between'>
            <div className='flex items-center space-x-3'>
              <div className='w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center'>
                <Users className='h-6 w-6 text-white' />
              </div>
              <div>
                <h1 className='font-semibold text-xl text-gray-900'>
                  The Impeccables
                </h1>
                <p className='text-sm text-gray-500'>Cultural Society</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={() => router.push('/admin/login')}
              className="flex items-center space-x-2 mt-2"
            >
              <Shield className="h-4 w-4" />
              <span>Admin Login</span>
            </Button>
          </div>
        </div>
      </header>

      {/*Hero Section */}
      <main className='container mx-auto px-4 py-16'>
        <div className='text-center max-w-4xl mx-auto'>
          <div className='mb-8'>
            <h1 className='text-4xl md:text-6xl font-bold text-gray-900 mb-4'>
              Welcome to{' '}
              <span className='bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent'>
                The Impeccables
              </span>
            </h1>
            <p className='text-lg md:text-xl text-gray-500 max-w-2xl mx-auto'>
              Celebrating creativity, fostering talent, and building a vibrant
              community of artists and performers. Join us in making every
              moment impeccable.
            </p>
          </div>
          {/*CTA Section */}
          <div className='mb-16'>
            <Card className='max-w-md mx-auto shadow-lg border-0 bg-white/80 backdrop-blur-sm'>
              <CardContent className='p-8'>
                <div className='mb-6'>
                  <QrCode className='h-12 w-12 mx-auto text-primary mb-4' />
                  <h3 className='text-xl text-gray-900 font-semibold mb-2'>
                    Join Our Society
                  </h3>
                  <p className='text-gray-500'>
                    Register now and get your permanent QR code for easy
                    attendance tracking.
                  </p>
                </div>
                <Button
                  onClick={() => router.push('/member')}
                  className='w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'
                  size='lg'
                >
                  Get Started
                </Button>
              </CardContent>
            </Card>
          </div>
          {/*Features Grid */}
          <div className='grid md:grid-cols-3 gap-8 mb-16'>
            <Card className='text-center shadow-lg border-0 bg-white/80 backdrop-blur-sm'>
              <CardContent className='p-6'>
                <Users className='h-12 w-12 text-primary mx-auto mb-4' />
                <h3 className='font-semibold mb-2'>Community</h3>
                <p className='text-sm text-muted-foreground'>
                  Join a vibrant community of creative minds and passionate
                  performers.
                </p>
              </CardContent>
            </Card>

            <Card className='text-center shadow-lg border-0 bg-white/80 backdrop-blur-sm'>
              <CardContent className='p-6'>
              <Calendar className="h-12 w-12 text-primary mx-auto mb-4" />
                <h3 className="font-semibold mb-2">Events</h3>
                <p className="text-sm text-muted-foreground">
                  Participate in exciting cultural events, workshops, and competitions.
                </p>
              </CardContent>
            </Card>

            <Card className='text-center shadow-lg border-0 bg-white/80 backdrop-blur-sm'>
              <CardContent className='p-6'>
              <QrCode className="h-12 w-12 text-primary mx-auto mb-4" />
                <h3 className="font-semibold mb-2">Easy Attendance</h3>
                <p className="text-sm text-muted-foreground">
                  Simple QR code system for seamless event attendance tracking.
                </p>
              </CardContent>
            </Card>
          </div>
          <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-8 border border-border">
            <h3 className="text-2xl font-semibold mb-4">About The Impeccables</h3>
            <p className="text-muted-foreground leading-relaxed max-w-3xl mx-auto">
              We are a dynamic cultural society dedicated to showcasing and nurturing artistic talents within our college community. 
              From dramatic performances to musical concerts, dance competitions to literary events, we provide a platform for 
              students to express their creativity and develop their skills in a supportive environment.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
