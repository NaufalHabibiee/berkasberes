// Re-mounts on every navigation, so each page fades in.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="bb-page flex flex-1 flex-col">{children}</div>;
}
