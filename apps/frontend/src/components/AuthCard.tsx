import Card from "@/components/Card";

type TAuthCard = {
  title: string;
  children: React.ReactNode;
};

export default function AuthCard({ title, children }: TAuthCard) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Card variant="highlight" padding="lg" className="w-full max-w-md">
        <h1 className="mb-6 text-center font-display text-h1 font-bold text-gold">
          {title}
        </h1>
        {children}
      </Card>
    </main>
  );
}
