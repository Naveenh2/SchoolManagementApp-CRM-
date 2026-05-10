export default function ReviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex-1 flex justify-center">
        {children}
      </div>
    </div>
  );
}