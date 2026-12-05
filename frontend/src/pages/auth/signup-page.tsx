import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon, UserIcon } from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { AuthLayout, CaptchaSpace, GoogleButton, iconSlotClass, inputClass, OrDivider } from '@/components/auth/auth-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@/components/ui/input-otp';
import { Spinner } from '@/components/ui/spinner';
import { emailTaken, signUp } from '@/lib/auth';

// Sign-up form. Demo: no email is sent; the code is always 123456.
const DEMO_CODE = '123456';
const orangeButton =
    'h-12 w-full rounded-none border-2 border-black bg-[#ff3e00] px-6 text-base font-bold text-white uppercase shadow-[4px_4px_0_0_#000] transition-all hover:bg-[#ff6d43] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none md:h-11';
const outlineButton =
    'rounded-none border-2 border-black font-bold uppercase shadow-[3px_3px_0_0_#000] transition-all hover:brightness-95 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none';

function Rule({ ok, children }: { ok: boolean; children: ReactNode }) {
    return (
        <div className="flex items-center gap-2">
            <span className={`inline-block size-2 rounded-full ${ok ? 'bg-green-600' : 'bg-gray-300'}`} />
            <span className={ok ? 'font-semibold text-green-600' : 'text-gray-500'}>{children}</span>
        </div>
    );
}

function PasswordField({
    id,
    label,
    value,
    onChange,
    show,
    onToggle,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (v: string) => void;
    show: boolean;
    onToggle: () => void;
}) {
    return (
        <Field>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <div className="relative">
                <div className={iconSlotClass}>
                    <LockIcon className="size-5" />
                </div>
                <Input
                    id={id}
                    type={show ? 'text' : 'password'}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    required
                    placeholder="••••••••"
                    className={`${inputClass} pr-10`}
                />
                <button
                    type="button"
                    onClick={onToggle}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-black"
                    aria-label={show ? 'Hide password' : 'Show password'}
                >
                    {show ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
                </button>
            </div>
        </Field>
    );
}

export default function SignupPage() {
    const [step, setStep] = useState<'details' | 'password' | 'verify'>('details');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [resendMessage, setResendMessage] = useState('');
    const [resendCooldown, setResendCooldown] = useState(0);

    const hasMinLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const t = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
        return () => clearTimeout(t);
    }, [resendCooldown]);

    const later = (fn: () => void) => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            fn();
        }, 500);
    };

    const handleDetails = (e: FormEvent) => {
        e.preventDefault();
        setError('');
        later(() => (emailTaken(email) ? setError('An account with this email already exists. Sign in instead.') : setStep('password')));
    };

    const handleSignup = (e: FormEvent) => {
        e.preventDefault();
        if (!(hasMinLength && hasUppercase && hasLowercase && hasNumber)) return setError('Password does not meet all requirements.');
        if (password !== confirmPassword) return setError('Passwords do not match.');
        setError('');
        later(() => {
            setStep('verify');
            setResendCooldown(60);
        });
    };

    const handleVerify = (e: FormEvent) => {
        e.preventDefault();
        setError('');
        later(() => {
            if (otp !== DEMO_CODE) return setError('Invalid code. In the demo the code is 123456.');
            const err = signUp(name, email, password);
            if (err) return setError(err);
            window.location.assign('/learn');
        });
    };

    const googleNote = () => setError('Google sign-up is not part of the demo. Use the form below.');

    return (
        <AuthLayout
            title="Sign Up - Quiz Gm | Create Your Free Account"
            description="Create your free Quiz Gm account and start practising for GABECE and WASSCE."
        >
            <Card className="mx-auto w-full max-w-[520px] min-w-0 overflow-hidden rounded-2xl border-2 border-black bg-white shadow-[6px_6px_0_0_#000]">
                {step === 'details' && (
                    <>
                        <CardHeader>
                            <CardTitle className="text-2xl font-black tracking-tight uppercase">Create Account</CardTitle>
                            <CardDescription>Step 1 of 2 — enter your name and email.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <GoogleButton onClick={googleNote} />
                            <OrDivider className="my-4" />
                            <form onSubmit={handleDetails}>
                                <FieldGroup className="flex flex-col gap-4">
                                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                                        <Field>
                                            <FieldLabel htmlFor="name">Full Name</FieldLabel>
                                            <div className="relative">
                                                <div className={iconSlotClass}>
                                                    <UserIcon className="size-5" />
                                                </div>
                                                <Input
                                                    id="name"
                                                    value={name}
                                                    onChange={(e) => setName(e.target.value)}
                                                    required
                                                    placeholder="e.g. Zak Sall"
                                                    className={`${inputClass} pr-4`}
                                                />
                                            </div>
                                        </Field>
                                        <Field>
                                            <FieldLabel htmlFor="signup-email">Email</FieldLabel>
                                            <div className="relative">
                                                <div className={iconSlotClass}>
                                                    <MailIcon className="size-5" />
                                                </div>
                                                <Input
                                                    id="signup-email"
                                                    type="email"
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    required
                                                    placeholder="you@gmail.com"
                                                    className={`${inputClass} pr-4`}
                                                />
                                            </div>
                                        </Field>
                                    </div>
                                    {error && <p className="min-w-0 text-sm font-semibold break-words text-destructive">{error}</p>}
                                    <CaptchaSpace />
                                    <Button type="submit" disabled={loading} className={orangeButton}>
                                        {loading && <Spinner data-icon="inline-start" />}
                                        Next
                                    </Button>
                                </FieldGroup>
                            </form>
                            <p className="mt-4 text-center text-sm">
                                Already have an account?{' '}
                                <a href="/login" className="font-semibold underline underline-offset-4">
                                    Sign In
                                </a>
                            </p>
                        </CardContent>
                    </>
                )}

                {step === 'password' && (
                    <>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="text-2xl font-black tracking-tight uppercase">Create Account</CardTitle>
                                    <CardDescription>Step 2 of 2 — choose a password.</CardDescription>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setError('');
                                        setStep('details');
                                    }}
                                    className={`h-9 px-3 text-xs ${outlineButton}`}
                                >
                                    Back
                                </Button>
                            </div>
                            {error && <p className="mt-2 min-w-0 text-sm font-semibold break-words text-destructive">{error}</p>}
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSignup}>
                                <FieldGroup className="flex flex-col gap-4">
                                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                                        <PasswordField
                                            id="signup-password"
                                            label="Password"
                                            value={password}
                                            onChange={setPassword}
                                            show={showPassword}
                                            onToggle={() => setShowPassword((s) => !s)}
                                        />
                                        <PasswordField
                                            id="confirm"
                                            label="Confirm"
                                            value={confirmPassword}
                                            onChange={setConfirmPassword}
                                            show={showPassword}
                                            onToggle={() => setShowPassword((s) => !s)}
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1 text-xs">
                                        <Rule ok={hasMinLength}>Min 8 characters</Rule>
                                        <Rule ok={hasUppercase}>Uppercase letter</Rule>
                                        <Rule ok={hasLowercase}>Lowercase letter</Rule>
                                        <Rule ok={hasNumber}>Number</Rule>
                                    </div>
                                    <div className="mt-2 flex gap-3">
                                        <Button type="submit" disabled={loading} className={orangeButton}>
                                            {loading ? (
                                                <>
                                                    <Spinner data-icon="inline-start" />
                                                    Creating...
                                                </>
                                            ) : (
                                                'Sign Up'
                                            )}
                                        </Button>
                                    </div>
                                </FieldGroup>
                            </form>
                        </CardContent>
                    </>
                )}

                {step === 'verify' && (
                    <>
                        <CardHeader>
                            <CardTitle className="text-2xl font-black tracking-tight uppercase">Check your inbox</CardTitle>
                            <CardDescription className="break-words">
                                Enter the 6-digit code we sent to <span className="font-semibold break-all">{email}</span>.
                            </CardDescription>
                            <p className="mt-2 text-sm text-muted-foreground">
                                After you verify and sign in, choose GABECE or WASSCE so we can personalise your subjects and past papers.
                            </p>
                            <p className="mt-2 text-sm font-semibold text-sky-700">Demo: no email is sent. Your code is 123456.</p>
                            {error && (
                                <p className="mt-2 min-w-0 text-sm font-semibold break-words text-destructive" role="alert">
                                    {error}
                                </p>
                            )}
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleVerify} className="flex flex-col items-center gap-6">
                                <InputOTP maxLength={6} pattern={REGEXP_ONLY_DIGITS} value={otp} onChange={setOtp}>
                                    <InputOTPGroup>
                                        {[0, 1, 2].map((i) => (
                                            <InputOTPSlot
                                                key={i}
                                                index={i}
                                                className="size-10 rounded-xl border-2 border-black text-base sm:size-12 sm:text-lg"
                                            />
                                        ))}
                                    </InputOTPGroup>
                                    <InputOTPSeparator />
                                    <InputOTPGroup>
                                        {[3, 4, 5].map((i) => (
                                            <InputOTPSlot
                                                key={i}
                                                index={i}
                                                className="size-10 rounded-xl border-2 border-black text-base sm:size-12 sm:text-lg"
                                            />
                                        ))}
                                    </InputOTPGroup>
                                </InputOTP>
                                <Button type="submit" disabled={loading || otp.length < 6} className={orangeButton}>
                                    {loading ? (
                                        <>
                                            <Spinner data-icon="inline-start" />
                                            Verifying...
                                        </>
                                    ) : (
                                        'Verify Email'
                                    )}
                                </Button>
                                <div className="flex w-full flex-col items-center gap-2 text-center">
                                    {resendMessage ? (
                                        <p className="text-sm font-semibold text-green-700" role="status">
                                            {resendMessage}
                                        </p>
                                    ) : (
                                        <p className="text-xs text-gray-500">Check your spam folder too. The code expires in 10 minutes.</p>
                                    )}
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            setResendMessage('A new code was sent (demo code: 123456).');
                                            setResendCooldown(60);
                                        }}
                                        disabled={resendCooldown > 0}
                                        className={`h-10 w-full px-4 text-sm disabled:cursor-not-allowed disabled:opacity-60 ${outlineButton}`}
                                    >
                                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                                    </Button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setOtp('');
                                            setError('');
                                            setResendMessage('');
                                            setStep('details');
                                        }}
                                        className="text-sm font-semibold underline underline-offset-4 hover:text-[#ff3e00]"
                                    >
                                        Change email address
                                    </button>
                                </div>
                            </form>
                        </CardContent>
                    </>
                )}
            </Card>
        </AuthLayout>
    );
}
