export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span className="page-veil" aria-hidden="true" />
      <div className="page-enter">{children}</div>
    </>
  );
}
