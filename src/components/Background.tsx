export default function Background({ blur = false }: { blur?: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
      <div
        className={`absolute inset-0 bg-cover bg-center ${
          blur ? "scale-105 blur-md" : ""
        }`}
        style={{ backgroundImage: "url('/images/bg.jpg')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-primary/80 via-primary/45 to-primary/95" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(2,6,23,0.45)_100%)]" />
    </div>
  );
}
