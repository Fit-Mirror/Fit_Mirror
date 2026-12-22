import { Dumbbell, Salad, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { REWARD_ITEMS } from '../../mobile/flow.mjs';

const rewardIcons = { gym: Dumbbell, equipment: ShoppingBag, meal: Salad };

export default function Store() {
  return (
    <div className="fit-page">
      <h1 className="fit-title">Store</h1>
      <p className="mb-6 mt-2 text-sm text-muted-foreground">Preview rewards you could redeem with FIT.</p>
      <ul className="grid gap-3 sm:grid-cols-3">
        {REWARD_ITEMS.map(item => {
          const Icon = rewardIcons[item.id] || ShoppingBag;
          return (
            <li key={item.id}>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="min-h-12 w-full justify-start gap-3">
                    <Icon className="size-5 shrink-0 text-accent" aria-hidden="true" />
                    {item.name}
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{item.name}</DialogTitle>
                    <DialogDescription>This is a preview of a future reward.</DialogDescription>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
