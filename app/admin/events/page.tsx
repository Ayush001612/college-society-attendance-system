'use client';
import AdminLayout from '@/app/admin/adminLayout';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Button } from '@/app/components/ui/button';
import { Textarea } from '@/app/components/ui/textarea';
import { Badge } from '@/app/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Plus,
  Edit,
  Trash2,
  Eye,
} from 'lucide-react';
import { useState } from 'react';
import {
  collection,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  where,
  getDocs,
  query,
  writeBatch,
  DocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db } from '@/firebaseconfig';
import { useEffect } from 'react';
interface Event {
  id: string;
  name: string;
  description: string;
  date: string;
  eventnumber?: number;
  time: string;
  location: string;
  category: string;
  status: 'upcoming' | 'active' | 'completed';
  attendees: number;
  maxAttendees?: number;
}

interface EventManagementProps {
  onNavigate: (view: string) => void;
  onLogout: () => void;
  adminUser: { id: string; name: string; email: string } | null;
}

export default function EventManagement({
  onNavigate,
  onLogout,
  adminUser,
}: EventManagementProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString();
  const formatTime = (timeStr: string) => timeStr; // optional: format "HH:MM AM/PM"

  const getStatusBadge = (status: Event['status']) => {
    const color =
      status === 'upcoming' ? 'blue' : status === 'active' ? 'green' : 'gray';
    return (
      <Badge variant='outline' className={`text-${color}-600`}>
        {status}
      </Badge>
    );
  };

  const [stats, setStats] = useState({ upcoming: 0, active: 0, attendees: 0 });
  const [newEvent, setNewEvent] = useState({
    name: '',
    description: '',
    date: '',
    time: '',
    location: '',
    category: '',
    maxAttendees: '',
  });

  const categories = ['Music', 'Dance', 'Art', 'Workshop', 'Seminar'];

  //  Fetch events realtime
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'events'), (snapshot) => {
      const eventsData: Event[] = snapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<Event, 'id'>),
        id: docSnap.id,
      }));

      // calculate stats
      const upcoming = eventsData.filter((e) => e.status === 'upcoming').length;
      const active = eventsData.filter((e) => e.status === 'active').length;
      const attendees = eventsData.reduce((sum, e) => sum + e.attendees, 0);

      setEvents(eventsData);
      setStats({ upcoming, active, attendees });
    });

    return () => unsub();
  }, []);

  // 🗑 Delete event
  const handleDelete = async (id: string) => {
    await deleteDoc(doc(db, 'events', id));
  };

  const handleSetActive = async (id: string) => {
    //ensure only 1 active event at a time
    const batch = writeBatch(db);

    //demotes any currently active event

    const activeQ = query(
      collection(db, 'events'),
      where('status', '==', 'active')
    );
    const activeSnap = await getDocs(activeQ);
    activeSnap.forEach((docSnap: DocumentSnapshot<DocumentData>) => {
      if (docSnap.id !== id) {
        batch.update(doc(db, 'events', docSnap.id), { status: 'upcoming' });
      }
    });
    // set this one active
    batch.update(doc(db, 'events', id), { status: 'active' });
    await batch.commit();
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await addDoc(collection(db, 'events'), {
        name: newEvent.name,
        description: newEvent.description,
        date: newEvent.date,
        time: newEvent.time,
        location: newEvent.location,
        category: newEvent.category,
        maxAttendees: newEvent.maxAttendees
          ? Number(newEvent.maxAttendees)
          : undefined,
        status: 'upcoming', // default
        attendees: 0,
      });
      setNewEvent({
        name: '',
        description: '',
        date: '',
        time: '',
        location: '',
        category: '',
        maxAttendees: '',
      });
      setShowCreateForm(false);
    } catch (err) {
      console.error('Error creating event:', err);
    }
  };

  return (
    <AdminLayout
      currentView='event-management'
      onNavigate={onNavigate}
      onLogout={onLogout}
      adminUser={adminUser}
    >
      <div className='p-6'>
        {/* Header */}
        <div className='mb-8'>
          <div className='flex justify-between items-center'>
            <div>
              <h1 className='text-3xl font-bold text-foreground mb-2'>
                Event Management
              </h1>
              <p className='text-muted-foreground'>
                Create, schedule, and manage cultural society events
              </p>
            </div>
            <Button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className='bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'
            >
              <Plus className='h-4 w-4 mr-2' />
              Create Event
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-8'>
          <Card className='border-0 shadow-sm'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-muted-foreground mb-1'>
                    Upcoming Events
                  </p>
                  <p className='text-2xl font-bold text-foreground'>
                    {stats.upcoming}
                  </p>
                </div>
                <Calendar className='h-8 w-8 text-blue-600' />
              </div>
            </CardContent>
          </Card>

          <Card className='border-0 shadow-sm'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-muted-foreground mb-1'>
                    Active Events
                  </p>
                  <p className='text-2xl font-bold text-foreground'>
                    {stats.active}
                  </p>
                </div>
                <Clock className='h-8 w-8 text-green-600' />
              </div>
            </CardContent>
          </Card>

          <Card className='border-0 shadow-sm'>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm text-muted-foreground mb-1'>
                    Total Attendees
                  </p>
                  <p className='text-2xl font-bold text-foreground'>
                    {stats.attendees}
                  </p>
                </div>
                <Users className='h-8 w-8 text-purple-600' />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Create Event Form */}
        {showCreateForm && (
          <Card className='border-0 shadow-sm mb-8'>
            <CardHeader>
              <CardTitle>Create New Event</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateEvent} className='space-y-6'>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                  <div className='space-y-2'>
                    <Label htmlFor='eventName'>Event Name</Label>
                    <Input
                      id='eventName'
                      type='text'
                      value={newEvent.name}
                      onChange={(e) =>
                        setNewEvent((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder='e.g., Summer Music Festival'
                      required
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='category'>Category</Label>
                    <Select
                      value={newEvent.category}
                      onValueChange={(value) =>
                        setNewEvent((prev) => ({ ...prev, category: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder='Select category' />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='eventDate'>Date</Label>
                    <Input
                      id='eventDate'
                      type='date'
                      value={newEvent.date}
                      onChange={(e) =>
                        setNewEvent((prev) => ({
                          ...prev,
                          date: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='eventTime'>Time</Label>
                    <Input
                      id='eventTime'
                      type='time'
                      value={newEvent.time}
                      onChange={(e) =>
                        setNewEvent((prev) => ({
                          ...prev,
                          time: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='location'>Location</Label>
                    <Input
                      id='location'
                      type='text'
                      value={newEvent.location}
                      onChange={(e) =>
                        setNewEvent((prev) => ({
                          ...prev,
                          location: e.target.value,
                        }))
                      }
                      placeholder='e.g., Main Auditorium'
                      required
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label htmlFor='maxAttendees'>
                      Max Attendees (Optional)
                    </Label>
                    <Input
                      id='maxAttendees'
                      type='number'
                      value={newEvent.maxAttendees}
                      onChange={(e) =>
                        setNewEvent((prev) => ({
                          ...prev,
                          maxAttendees: e.target.value,
                        }))
                      }
                      placeholder='e.g., 50'
                      min='1'
                    />
                  </div>
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='description'>Description</Label>
                  <Textarea
                    id='description'
                    value={newEvent.description}
                    onChange={(e) =>
                      setNewEvent((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder='Describe the event, activities, and what attendees can expect...'
                    rows={3}
                    required
                  />
                </div>

                <div className='flex space-x-4'>
                  <Button
                    type='submit'
                    className='bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'
                  >
                    Create Event
                  </Button>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => setShowCreateForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Events List /actio */}
        <Card className='border-0 shadow-sm'>
          <CardHeader>
            <CardTitle>All Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className='space-y-4'>
              {events.map((event) => (
                <div
                  key={event.id}
                  className='p-6 border rounded-lg bg-white shadow-sm'
                >
                  <div className='flex justify-between items-start mb-4'>
                    <div className='flex-1'>
                      <div className='flex items-center space-x-3 mb-2'>
                        <h3 className='font-semibold text-lg'>{event.name}</h3>
                        {getStatusBadge(event.status)}
                        <Badge variant='outline' className='text-xs'>
                          {event.category}
                        </Badge>
                      </div>
                      <p className='text-muted-foreground mb-3'>
                        {event.description}
                      </p>

                      <div className='grid grid-cols-1 md:grid-cols-3 gap-4 text-sm'>
                        <div className='flex items-center space-x-2'>
                          <Calendar className='h-4 w-4 text-muted-foreground' />
                          <span>{formatDate(event.date)}</span>
                        </div>
                        <div className='flex items-center space-x-2'>
                          <Clock className='h-4 w-4 text-muted-foreground' />
                          <span>{formatTime(event.time)}</span>
                        </div>
                        <div className='flex items-center space-x-2'>
                          <MapPin className='h-4 w-4 text-muted-foreground' />
                          <span>{event.location}</span>
                        </div>
                      </div>
                    </div>

                    <div className='flex flex-col items-end space-y-3 ml-6'>
                      <div className='text-right'>
                        <p className='font-medium'>
                          {event.attendees} attendees
                        </p>
                        {event.maxAttendees && (
                          <p className='text-sm text-muted-foreground'>
                            / {event.maxAttendees} max
                          </p>
                        )}
                      </div>

                      <div className='flex space-x-2'>
                        <Button
                          size='sm'
                          variant='outline'
                          onClick={() => {
                            setSelectedEvent(event);
                            setIsViewModalOpen(true);
                          }}
                        >
                          <Eye className='h-3 w-3 mr-1' />
                          View
                        </Button>
                        <Button
                          size='sm'
                          variant='outline'
                          onClick={() => {
                            setSelectedEvent(event);
                            setIsEditModalOpen(true);
                          }}
                        >
                          <Edit className='h-3 w-3 mr-1' />
                          Edit
                        </Button>
                        <Button
                          size='sm'
                          variant='outline'
                          className='text-red-600 hover:text-red-700'
                          onClick={() => handleDelete(event.id)}
                        >
                          <Trash2 className='h-3 w-3 mr-1' />
                          Delete
                        </Button>

                        <Button
                          size='sm'
                          variant='outline'
                          onClick={() => handleSetActive(event.id)}
                          disabled={event.status === 'active'}
                        >
                          Set Active
                        </Button>
                      </div>
                    </div>
                  </div>

                  {event.maxAttendees && (
                    <div className='mt-4'>
                      <div className='flex justify-between text-sm mb-1'>
                        <span>Attendance</span>
                        <span>
                          {Math.round(
                            (event.attendees / event.maxAttendees) * 100
                          )}
                          % full
                        </span>
                      </div>
                      <div className='w-full bg-gray-200 rounded-full h-2'>
                        <div
                          className='bg-gradient-to-r from-blue-600 to-purple-600 h-2 rounded-full transition-all'
                          style={{
                            width: `${Math.min(
                              (event.attendees / event.maxAttendees) * 100,
                              100
                            )}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* View Event Modal */}
      {isViewModalOpen && selectedEvent && (
        <div className='fixed inset-0 bg-black/50 flex justify-center items-center z-50'>
          <div className='bg-white p-6 rounded-lg w-1/2 max-h-[90vh] overflow-y-auto'>
            <h2 className='text-xl font-bold mb-4'>{selectedEvent.name}</h2>
            <p>
              <strong>Category:</strong> {selectedEvent.category}
            </p>
            <p>
              <strong>Date:</strong> {formatDate(selectedEvent.date)}
            </p>
            <p>
              <strong>Time:</strong> {formatTime(selectedEvent.time)}
            </p>
            <p>
              <strong>Location:</strong> {selectedEvent.location}
            </p>
            <p>
              <strong>Description:</strong> {selectedEvent.description}
            </p>
            <p>
              <strong>Attendees:</strong> {selectedEvent.attendees}
            </p>
            {selectedEvent.maxAttendees && (
              <p>
                <strong>Max Attendees:</strong> {selectedEvent.maxAttendees}
              </p>
            )}
            <div className='mt-4 flex justify-end'>
              <Button onClick={() => setIsViewModalOpen(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Event Modal */}
      {isEditModalOpen && selectedEvent && (
        <div className='fixed inset-0 bg-black/50 flex justify-center items-center z-50'>
          <div className='bg-white p-6 rounded-lg w-1/2 max-h-[90vh] overflow-y-auto'>
            <h2 className='text-xl font-bold mb-4'>Edit Event</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const eventRef = doc(db, 'events', selectedEvent.id);
                await updateDoc(eventRef, {
                  name: selectedEvent.name,
                  description: selectedEvent.description,
                  date: selectedEvent.date,
                  time: selectedEvent.time,
                  location: selectedEvent.location,
                  status:selectedEvent.status,
                  category: selectedEvent.category,
                  maxAttendees: selectedEvent.maxAttendees
                    ? Number(selectedEvent.maxAttendees)
                    : undefined,
                });
                setIsEditModalOpen(false);
                setSelectedEvent(null);
              }}
              className='space-y-4'
            >
              <Label>Name</Label>
              <Input
                value={selectedEvent.name}
                onChange={(e) =>
                  setSelectedEvent({ ...selectedEvent, name: e.target.value })
                }
              />

              <Label>Category</Label>
              <Input
                value={selectedEvent.category}
                onChange={(e) =>
                  setSelectedEvent({
                    ...selectedEvent,
                    category: e.target.value,
                  })
                }
              />

              <Label>Date</Label>
              <Input
                type='date'
                value={selectedEvent.date}
                onChange={(e) =>
                  setSelectedEvent({ ...selectedEvent, date: e.target.value })
                }
              />

              <Label>Time</Label>
              <Input
                type='time'
                value={selectedEvent.time}
                onChange={(e) =>
                  setSelectedEvent({ ...selectedEvent, time: e.target.value })
                }
              />

              <Label>Location</Label>
              <Input
                value={selectedEvent.location}
                onChange={(e) =>
                  setSelectedEvent({
                    ...selectedEvent,
                    location: e.target.value,
                  })
                }
              />

              <Label>Description</Label>
              <Textarea
                value={selectedEvent.description}
                onChange={(e) =>
                  setSelectedEvent({
                    ...selectedEvent,
                    description: e.target.value,
                  })
                }
              />

              <Label>Max Attendees (Optional)</Label>
              <Input
                type='number'
                value={selectedEvent.maxAttendees || ''}
                onChange={(e) =>
                  setSelectedEvent({
                    ...selectedEvent,
                    maxAttendees: Number(e.target.value),
                  })
                }
              />
              <Label>Status</Label>
              <Select
                value={selectedEvent.status}
                onValueChange={(value) =>
                  setSelectedEvent({
                    ...selectedEvent,
                    status: value as Event['status'],
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder='Select status' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='upcoming'>Upcoming</SelectItem>
                  <SelectItem value='active'>Active</SelectItem>
                  <SelectItem value='completed'>Completed</SelectItem>
                </SelectContent>
              </Select>

              <div className='flex justify-end space-x-2'>
                <Button type='submit'>Save</Button>
                <Button
                  variant='outline'
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setSelectedEvent(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
