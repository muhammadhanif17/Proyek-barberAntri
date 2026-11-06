"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";

import { FormMessage } from "@/components/form/form-message";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitReview } from "@/lib/actions/antrean";

export type RatingTarget = { ticketId: string; shopId: string; shopName: string };

type Props = {
  target: RatingTarget | null;
  onClose: () => void;
  /** Dipanggil setelah ulasan terkirim. */
  onSubmitted?: () => void;
};

/** Dialog "Gimana hasil potongnya?" — bintang 1–5 + ulasan. */
export function RatingDialog({ target, onClose, onSubmitted }: Props) {
  const [shown, setShown] = useState(target);
  if (target && target !== shown) setShown(target);

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {shown && <RatingForm key={shown.ticketId} target={shown} onClose={onClose} onSubmitted={onSubmitted} />}
      </DialogContent>
    </Dialog>
  );
}

function RatingForm({
  target,
  onClose,
  onSubmitted,
}: {
  target: RatingTarget;
  onClose: () => void;
  onSubmitted?: () => void;
}) {
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send() {
    setError(null);
    startTransition(async () => {
      const result = await submitReview({ ticketId: target.ticketId, shopId: target.shopId, stars, comment });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.success("Terima kasih atas ulasanmu!");
      onClose();
      onSubmitted?.();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Gimana hasil potongnya?</DialogTitle>
        <DialogDescription>Beri nilai untuk {target.shopName}</DialogDescription>
      </DialogHeader>
      <div className="flex justify-center gap-1.5" role="radiogroup" aria-label="Nilai">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={stars === n}
            aria-label={`${n} bintang`}
            onClick={() => setStars(n)}
            className="flex size-12 items-center justify-center rounded-full hover:bg-bg"
          >
            <Star
              className={cn("size-9", n <= stars ? "fill-highlight text-highlight" : "text-input")}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ulasan">Ulasan (opsional)</Label>
        <Textarea
          id="ulasan"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={500}
          placeholder="Ceritakan pengalamanmu, mis. hasilnya rapi dan kapsternya ramah."
        />
      </div>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Nanti saja
        </Button>
        <Button onClick={send} disabled={pending}>
          {pending ? "Mengirim…" : "Kirim ulasan"}
        </Button>
      </DialogFooter>
    </div>
  );
}
