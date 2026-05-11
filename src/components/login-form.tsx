"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Loader2, AlertTriangle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useTranslation } from "@/context/translation-context";

const formSchema = z.object({
  email: z.string().email("Invalid email address."),
  password: z.string().min(1, "Password is required."),
});

type LoginFormValues = z.infer<typeof formSchema>;

export function LoginForm() {
  const router = useRouter();
  const auth = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRateLimited, setIsRateLimited] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(formSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    if (isLoading || !auth) return;
    setIsLoading(true);
    setErrorMessage(null);
    setIsRateLimited(false);
    
    try {
      await signInWithEmailAndPassword(auth, data.email, data.password);
      router.push("/dashboard");
    } catch (error: any) {
      let message = t('common.error');
      
      if (error.code === 'auth/too-many-requests') {
          setIsRateLimited(true);
          message = t('auth.rate_limit_desc');
      } else if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
          message = t('auth.invalid_credentials');
      } else if (error.code === 'auth/user-disabled') {
          message = t('auth.blocked_desc');
      } else if (error.code === 'auth/network-request-failed') {
          message = t('auth.network_error');
      }

      setErrorMessage(message);
      
      toast({
        variant: "destructive",
        title: isRateLimited ? t('auth.rate_limit_title') : t('common.error'),
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {errorMessage && (
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/50 animate-in fade-in slide-in-from-top-2">
          {isRateLimited ? <Clock className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          <AlertTitle>{isRateLimited ? t('auth.rate_limit_title') : t('common.error')}</AlertTitle>
          <AlertDescription className="text-xs leading-relaxed">
            {errorMessage}
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email" className="text-white/70">{t('auth.email')}</Label>
          <Input
            id="email"
            type="email"
            placeholder="warrior@example.com"
            disabled={isLoading || isRateLimited}
            autoComplete="email"
            {...register("email")}
            className="bg-white/5 border-white/10"
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password" className="text-white/70">{t('auth.password')}</Label>
          <Input 
              id="password" 
              type="password" 
              disabled={isLoading || isRateLimited}
              autoComplete="current-password"
              {...register("password")} 
              className="bg-white/5 border-white/10"
          />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
        <Button 
          type="submit" 
          disabled={isLoading || isRateLimited} 
          className="w-full glass-bezel-interactive font-black uppercase tracking-widest text-xs h-10"
        >
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isRateLimited ? t('auth.validating') : isLoading ? t('auth.validating') : t('auth.enter_arena')}
        </Button>
      </form>
      
      {isRateLimited && (
        <p className="text-[10px] text-center text-muted-foreground animate-pulse">
          {t('auth.security_note')}
        </p>
      )}
    </div>
  );
}