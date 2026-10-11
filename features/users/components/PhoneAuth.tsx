/**
 * Phone Authentication Component
 * OTP-based login/signup flow
 */

'use client';

import { useState } from 'react';
import { useAuthStore } from '@/shared/hooks/useAuthStore';
import { createPhoneNumber } from '@/core/value-objects/common';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/Card';

type AuthStep = 'phone' | 'otp';

export const PhoneAuth = () => {
  const [step, setStep] = useState<AuthStep>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');

  const { sendOTP, verifyOTP, isLoading, error, clearError } = useAuthStore();

  const handleSendOTP = async () => {
    clearError();
    try {
      const phoneNumber = createPhoneNumber(phone);
      await sendOTP(phoneNumber);
      setStep('otp');
    } catch (err) {
      // Error handled by store
    }
  };

  const handleVerifyOTP = async () => {
    clearError();
    try {
      const phoneNumber = createPhoneNumber(phone);
      const success = await verifyOTP(phoneNumber, otp);
      if (success) {
        // Redirect handled by parent
      }
    } catch (err) {
      // Error handled by store
    }
  };

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle>
          {step === 'phone' ? 'Sign In / Sign Up' : 'Enter Verification Code'}
        </CardTitle>
      </CardHeader>

      <CardContent>
        {step === 'phone' ? (
          <PhoneStep
            phone={phone}
            setPhone={setPhone}
            onSubmit={handleSendOTP}
            isLoading={isLoading}
            error={error}
          />
        ) : (
          <OTPStep
            otp={otp}
            setOtp={setOtp}
            onSubmit={handleVerifyOTP}
            onBack={() => setStep('phone')}
            isLoading={isLoading}
            error={error}
          />
        )}
      </CardContent>
    </Card>
  );
};

interface PhoneStepProps {
  phone: string;
  setPhone: (phone: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  error: string | null;
}

const PhoneStep = ({ phone, setPhone, onSubmit, isLoading, error }: PhoneStepProps) => (
  <div className="space-y-4">
    <Input
      type="tel"
      label="Phone Number"
      placeholder="+1234567890"
      value={phone}
      onChange={(e) => setPhone(e.target.value)}
      {...(error && { error })}
      helperText="Enter your phone number in international format (+country code)"
    />
    <Button onClick={onSubmit} isLoading={isLoading} className="w-full">
      Send Verification Code
    </Button>
  </div>
);

interface OTPStepProps {
  otp: string;
  setOtp: (otp: string) => void;
  onSubmit: () => void;
  onBack: () => void;
  isLoading: boolean;
  error: string | null;
}

const OTPStep = ({ otp, setOtp, onSubmit, onBack, isLoading, error }: OTPStepProps) => (
  <div className="space-y-4">
    <Input
      type="text"
      label="Verification Code"
      placeholder="000000"
      value={otp}
      onChange={(e) => setOtp(e.target.value)}
      maxLength={6}
      {...(error && { error })}
      helperText="Enter the 6-digit code sent to your phone"
    />
    <div className="flex gap-2">
      <Button onClick={onBack} variant="secondary" className="flex-1">
        Back
      </Button>
      <Button onClick={onSubmit} isLoading={isLoading} className="flex-1">
        Verify
      </Button>
    </div>
  </div>
);
