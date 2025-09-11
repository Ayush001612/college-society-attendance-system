'use client';
import { Button } from '@/app/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { ArrowLeft, Shield, Eye, EyeOff } from 'lucide-react';
import { Alert, AlertDescription } from '@/app/components/ui/alert';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/firebaseconfig';

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handlesubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      console.log(auth);
      console.log(email);
      console.log(password);
      const response = await signInWithEmailAndPassword(auth, email, password);
      console.log('✅ Login successful');
      console.log(response);

      // Store admin user information
      const adminUser = {
        id: response.user.uid,
        name: response.user.displayName || 'Admin User',
        email: response.user.email || email,
      };

      localStorage.setItem('adminUser', JSON.stringify(adminUser));
      localStorage.setItem('isAdmin', 'true');

      router.push('/admin');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(String(err));
      }
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className='min-h-screen bg-gradient-to-br from-blue-50 to-purple-50'>
      {/*Header*/}
      <header className='bg-white/80 backdrop-blur-sm border-b border-border'>
        <div className='container mx-auto px-4 py-4'>
          <Button
            variant='ghost'
            size='sm'
            onClick={() => router.push('/')}
            className='flex items-center space-x-2'
          >
            <ArrowLeft className='h-4 w-4' />
            <span>Back to Home</span>
          </Button>
        </div>
      </header>
      <div className='container mx-auto px-4 py-16 max-w-md'>
        <div className='text-center mb-8'>
          <div className='w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4'>
            <Shield className='h-8 w-8 text-white' />
          </div>
          <div>
            <h1 className='text-3xl font-bold text-foreground mb-2'>
              Admin Login
            </h1>
            <p className='text-muted-foreground'>
              Access the attendance management dashboard
            </p>
          </div>
          <Card className='shadow-xl border-0 bg-white/90 backdrop-blur-sm'>
            <CardHeader>
              <CardTitle className='text-center'>
                The Impeccables Admin
              </CardTitle>
            </CardHeader>
            <CardContent>
              {error && (
                <Alert className='mb-6 border-red-200 bg-red-50'>
                  <AlertDescription className='text-red-700'>
                    {error}
                  </AlertDescription>
                </Alert>
              )}
              <form className='space-y-6' onSubmit={handlesubmit}>
                <div className='space-y-2'>
                  <Label htmlFor='email'>Email Address</Label>
                  <Input
                    id='email'
                    type='email'
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder='admin@impeccables.edu'
                    required
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='password'>Password</Label>
                  <div className='relative'>
                    <Input
                      id='password'
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder='Enter your password'
                      required
                    />
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='absolute right-0 top-0 h-full px-3'
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className='h-4 w-4' />
                      ) : (
                        <Eye className='h-4 w-4' />
                      )}
                    </Button>
                  </div>
                </div>
                <Button
                  type='submit'
                  className='w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'
                  size='lg'
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <div className='flex items-center space-x-2'>
                      <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
                      <span>Signing In...</span>
                    </div>
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
