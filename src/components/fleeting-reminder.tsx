
"use client";

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { Bell, BellRing, Calendar as CalendarIcon, Clock, Pill, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const ReminderSchema = z.object({
  medicationName: z.string().min(1, { message: 'Please enter a name for your reminder.' }),
  reminderDate: z.date({
    required_error: 'A date is required.',
  }),
  reminderHour: z.string({
    required_error: 'Please select an hour.',
  }),
  reminderMinute: z.string({
    required_error: 'Please select a minute.',
  }),
});

type ReminderFormData = z.infer<typeof ReminderSchema>;

interface Reminder {
  medicationName: string;
  time: Date;
  timerId: NodeJS.Timeout;
}

const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
const minutes = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, '0'));

export function FleetingReminder() {
  const [reminder, setReminder] = React.useState<Reminder | null>(null);
  const [notificationPermission, setNotificationPermission] = React.useState('default');
  const { toast } = useToast();

  const form = useForm<ReminderFormData>({
    resolver: zodResolver(ReminderSchema),
    defaultValues: {
      medicationName: '',
    },
  });

  React.useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  React.useEffect(() => {
    // Cleanup timer if component unmounts
    return () => {
      if (reminder) {
        clearTimeout(reminder.timerId);
      }
    };
  }, [reminder]);

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      toast({
        variant: 'destructive',
        title: 'Notifications not supported',
        description: 'Your browser does not support desktop notifications.',
      });
      return 'denied';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    
    if (permission === 'denied') {
      toast({
        variant: 'destructive',
        title: 'Notifications Blocked',
        description: 'Please enable notifications in your browser settings to receive reminders.',
      });
    }

    return permission;
  };

  const handleSetReminder = async (data: ReminderFormData) => {
    const permission = await requestNotificationPermission();
    if (permission !== 'granted') {
      return;
    }
    
    const reminderDateTime = new Date(data.reminderDate);
    reminderDateTime.setHours(parseInt(data.reminderHour, 10));
    reminderDateTime.setMinutes(parseInt(data.reminderMinute, 10));
    reminderDateTime.setSeconds(0);

    const now = new Date();
    if (reminderDateTime <= now) {
      toast({
        variant: 'destructive',
        title: 'Invalid Time',
        description: 'Please select a time in the future.',
      });
      return;
    }

    const delay = reminderDateTime.getTime() - now.getTime();

    const timerId = setTimeout(() => {
      new Notification('Time for your medication!', {
        body: `It's time to take your ${data.medicationName}.`,
        icon: '/favicon.ico', // A generic icon
      });
      setReminder(null);
      form.reset();
    }, delay);

    setReminder({
      medicationName: data.medicationName,
      time: reminderDateTime,
      timerId,
    });
  };

  const handleCancelReminder = () => {
    if (reminder) {
      clearTimeout(reminder.timerId);
      setReminder(null);
      form.reset();
    }
  };

  if (reminder) {
    return (
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="flex justify-center">
            <BellRing className="h-12 w-12 text-accent animate-pulse" />
          </div>
          <CardTitle className="font-headline text-2xl mt-4">Reminder Set!</CardTitle>
          <CardDescription>
            You will be notified to take{' '}
            <span className="font-semibold text-primary">{reminder.medicationName}</span> at{' '}
            <span className="font-semibold text-primary">{format(reminder.time, 'p, EEEE, MMMM do')}</span>.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex flex-col gap-4">
          <Button onClick={handleCancelReminder} variant="destructive" className="w-full">
            <XCircle className="mr-2 h-4 w-4" /> Cancel Reminder
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            You can close this tab, but the reminder will be canceled.
          </p>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="font-headline text-3xl">Fleeting Reminder</CardTitle>
          <Clock className="h-8 w-8 text-muted-foreground" />
        </div>
        <CardDescription className="pt-2">
          A simple, private tool for one-time reminders.
          <br />
          <span className="font-semibold">Your data is gone when you close this tab.</span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSetReminder)} className="space-y-6">
            <FormField
              control={form.control}
              name="medicationName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Medication or Task Name</FormLabel>
                  <FormControl>
                    <div className="relative">
                       <Pill className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                       <Input placeholder="e.g., Antibiotic" {...field} className="pl-9"/>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="reminderDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col sm:col-span-1">
                    <FormLabel>Date</FormLabel>
                     <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={'outline'}
                              className={cn(
                                'w-full pl-3 text-left font-normal',
                                !field.value && 'text-muted-foreground'
                              )}
                            >
                              {field.value ? (
                                format(field.value, 'PPP')
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                  control={form.control}
                  name="reminderHour"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-1">
                      <FormLabel>Hour</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Hour" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {hours.map(hour => <SelectItem key={hour} value={hour}>{hour}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="reminderMinute"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-1">
                      <FormLabel>Minute</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Min" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                           {minutes.map(min => <SelectItem key={min} value={min}>{min}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </div>
            <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" size="lg">
              <Bell className="mr-2 h-5 w-5" /> Set Reminder
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
