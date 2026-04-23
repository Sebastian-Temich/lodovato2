import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { CheckCircle, IceCream } from 'lucide-react';

export default function ActivationSuccess() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-brand-peach flex items-center justify-center p-4 relative overflow-hidden">
            {/* Polka Dots Pattern - reused from Login.tsx */}
            <div className="absolute inset-0 polka-dots" />

            <Card className="w-full max-w-md relative z-10 shadow-2xl border-0 text-center">
                <CardHeader className="pb-2 pt-8">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <IceCream className="w-10 h-10 text-brand-black" strokeWidth={2.5} />
                    </div>
                    <h1 className="text-3xl font-black text-brand-black tracking-tight uppercase">
                        Sukces!
                    </h1>
                </CardHeader>

                <CardContent className="pt-4 pb-8 px-8 space-y-6 flex flex-col items-center">
                    <div className="w-20 h-20 bg-brand-green/20 rounded-full flex items-center justify-center text-brand-green mb-2">
                        <CheckCircle className="w-10 h-10" strokeWidth={2.5} />
                    </div>

                    <p className="text-lg text-brand-black font-medium">
                        Twoje konto zostało aktywowane, możesz się zalogować.
                    </p>

                    <Button
                        onClick={() => navigate('/login')}
                        variant="brand"
                        size="lg"
                        className="w-full mt-4"
                    >
                        PRZEJDŹ DO LOGOWANIA
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
