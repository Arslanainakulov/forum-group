export function SectionLabel({ index, name }: { index: string; name: string }) {
  return (
    <div className="font-mono text-caption tracking-caption uppercase text-mute">
      {index} <span className="text-line mx-2">/</span> {name}
    </div>
  );
}
