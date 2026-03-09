import React, { useState, useEffect } from "react";
import { Habit, HabitColor, HabitFrequency } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const ICONS = ["🏃", "💪", "📚", "🧘", "💧", "🍎", "🛌", "✍️", "🎯", "🎸", "🧹", "💊", "🚴", "🌿", "🧠", "☀️", "🎨", "🏋️"];
const COLORS: { value: HabitColor; label: string; class: string }[] = [
  { value: "green",  label: "Green",  class: "bg-habit-green" },
  { value: "blue",   label: "Blue",   class: "bg-habit-blue" },
  { value: "purple", label: "Purple", class: "bg-habit-purple" },
  { value: "orange", label: "Orange", class: "bg-habit-orange" },
  { value: "rose",   label: "Rose",   class: "bg-habit-rose" },
  { value: "teal",   label: "Teal",   class: "bg-habit-teal" },
  { value: "amber",  label: "Amber",  class: "bg-habit-amber" },
  { value: "indigo", label: "Indigo", class: "bg-habit-indigo" },
];
const FREQUENCIES: { value: HabitFrequency; label: string }[] = [
  { value: "daily",   label: "Every day" },
  { value: "weekly",  label: "Weekly" },
];

interface HabitFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<Habit, "id" | "userId" | "createdAt">) => void;
  initialData?: Habit | null;
}

export function HabitForm({ open, onClose, onSubmit, initialData }: HabitFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("🎯");
  const [color, setColor] = useState<HabitColor>("green");
  const [frequency, setFrequency] = useState<HabitFrequency>("daily");
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setDescription(initialData.description || "");
      setIcon(initialData.icon);
      setColor(initialData.color);
      setFrequency(initialData.frequency);
    } else {
      setName(""); setDescription(""); setIcon("🎯"); setColor("green"); setFrequency("daily");
    }
    setError("");
  }, [initialData, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError("Habit name is required."); return; }
    onSubmit({ name: name.trim(), description: description.trim(), icon, color, frequency });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {initialData ? "Edit Habit" : "Create New Habit"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="habit-name">Name *</Label>
            <Input
              id="habit-name"
              placeholder="e.g. Morning run"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(""); }}
              className="bg-secondary border-border focus:border-primary"
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="habit-desc">Description <span className="text-muted-foreground">(optional)</span></Label>
            <Textarea
              id="habit-desc"
              placeholder="Why is this habit important to you?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-secondary border-border focus:border-primary resize-none"
              rows={2}
            />
          </div>

          {/* Icon picker */}
          <div className="space-y-1.5">
            <Label>Icon</Label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={cn(
                    "w-9 h-9 rounded-lg flex items-center justify-center text-lg transition-all",
                    icon === ic ? "bg-primary/20 ring-2 ring-primary scale-110" : "bg-secondary hover:bg-secondary/80"
                  )}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

          {/* Color picker */}
          <div className="space-y-1.5">
            <Label>Color</Label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  className={cn(
                    "w-8 h-8 rounded-full transition-all",
                    c.class,
                    color === c.value ? "ring-2 ring-offset-2 ring-offset-card ring-foreground scale-110" : "opacity-70 hover:opacity-100"
                  )}
                  title={c.label}
                />
              ))}
            </div>
          </div>

          {/* Frequency */}
          <div className="space-y-1.5">
            <Label>Frequency</Label>
            <div className="flex gap-2">
              {FREQUENCIES.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFrequency(f.value)}
                  className={cn(
                    "flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-all",
                    frequency === f.value
                      ? "bg-primary/15 border-primary/50 text-primary"
                      : "bg-secondary border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose} className="border-border">
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow-sm">
              {initialData ? "Save Changes" : "Create Habit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
