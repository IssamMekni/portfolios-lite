import { Button } from "@/components/ui/button";

export function SignOutButton({
  action,
}: {
  action: () => Promise<void>;
}) {
  return (
    <form action={action}>
      <Button className="min-h-10" type="submit" variant="outline">
        Sign out
      </Button>
    </form>
  );
}
