type TCampaignDescription = {
  description: string | null;
};

export default function CampaignDescription({
  description,
}: TCampaignDescription) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-lead font-bold text-foreground">
        Description
      </h2>
      {description ? (
        <p className="whitespace-pre-line text-body text-foreground/80">
          {description}
        </p>
      ) : (
        <p className="text-body text-muted">
          Le MJ n’a pas encore ajouté de description.
        </p>
      )}
    </section>
  );
}
