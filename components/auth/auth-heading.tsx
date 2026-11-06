export function AuthHeading({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-[28px] leading-tight font-bold tracking-tight tablet:text-[30px]">{title}</h1>
      {description && <p className="text-[15px] text-pretty text-muted-foreground">{description}</p>}
    </div>
  );
}
