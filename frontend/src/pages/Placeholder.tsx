
interface PlaceholderProps {
  title: string;
}

export default function Placeholder({ title }: PlaceholderProps) {
  return (
    <div className="space-y-2">
      <h2 className="text-2xl font-semibold tracking-tight">
        {title}
      </h2>
      <p className="text-sm text-muted-foreground">
        Cette section sera développée prochainement.
      </p>
    </div>
  );
}
