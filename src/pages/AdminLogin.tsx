import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Rocket, User, KeyRound, AlertCircle, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Admin Secret is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface AdminLoginProps {
  handleLogin: (values: LoginFormData) => Promise<void>;
  loginLoading: boolean;
  loginError: string;
  handleExit?: () => void;
}

export default function AdminLogin({
  handleLogin,
  loginLoading,
  loginError,
  handleExit,
}: AdminLoginProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: 'admin',
      password: '',
    },
  });

  return (
    <div className="flex items-center justify-center min-h-screen w-screen bg-background p-4">
      <Card className="w-full max-w-md bg-card/90 border-border/80 shadow-2xl backdrop-blur-md">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <Rocket className="w-6 h-6 animate-pulse" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Suhbatdosh Admin</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Enter your credentials to manage application data
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {loginError && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-sm font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(handleLogin)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  {...register('username')}
                  placeholder="admin"
                  disabled={loginLoading}
                  className="pl-9 bg-background/50"
                />
              </div>
              {errors.username && (
                <p className="text-xs text-destructive">{errors.username.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Password (Admin Secret)
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  {...register('password')}
                  placeholder="Admin Secret..."
                  disabled={loginLoading}
                  className="pl-9 bg-background/50"
                />
              </div>
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" disabled={loginLoading} className="w-full font-semibold">
              {loginLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Logging in...
                </>
              ) : (
                'Login'
              )}
            </Button>
          </form>

          {handleExit && (
            <Button variant="ghost" className="w-full text-xs text-muted-foreground" onClick={handleExit}>
              Exit Admin Panel
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
