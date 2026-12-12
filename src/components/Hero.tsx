import { MapPin, Sun } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface HeroProps {
  location: string;
  onLocationChange: (location: string) => void;
  onSearch: () => void;
  loading: boolean;
}

export const Hero = ({ location, onLocationChange, onSearch, loading }: HeroProps) => (
  <section className="relative overflow-hidden border-b border-border bg-card px-4 py-20 md:py-24">
    <div className="container relative z-10 mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1.1fr_0.9fr]">
      <div className="max-w-2xl space-y-5">
        <p className="text-sm font-medium text-primary">Weather-aware plans for your day</p>
        <h1 className="font-display text-4xl font-semibold leading-tight text-foreground md:text-6xl">
          Make the most of the weather
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
          Check the forecast, air quality and activity ideas for any city.
        </p>
        <form className="flex max-w-xl flex-col gap-3 pt-3 sm:flex-row" onSubmit={(event) => { event.preventDefault(); onSearch(); }}>
          <div className="relative flex-1">
            <MapPin aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              aria-label="City or town"
              placeholder="Enter a city or town"
              value={location}
              onChange={(event) => onLocationChange(event.target.value)}
              className="h-12 border-border bg-background pl-10 text-base"
            />
          </div>
          <Button type="submit" size="lg" disabled={loading} className="h-12 px-6 font-medium">
            {loading ? "Checking weather…" : "Check weather"}
          </Button>
        </form>
      </div>
      <div className="relative mx-auto w-full max-w-md">
        <div className="relative overflow-hidden rounded-3xl border border-sky-200 bg-sky-50 p-7 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Your next good day starts here</p>
              <p className="mt-2 text-2xl font-medium text-foreground">Plan around the forecast</p>
            </div>
            <Sun aria-hidden="true" className="h-10 w-10 text-amber-500" strokeWidth={1.5} />
          </div>
          <div className="mt-8 grid grid-cols-3 gap-3 border-t border-slate-300/60 pt-5 dark:border-slate-700">
            <div><p className="text-xs text-muted-foreground">Weather</p><p className="mt-1 font-medium">Live</p></div>
            <div><p className="text-xs text-muted-foreground">Air quality</p><p className="mt-1 font-medium">Included</p></div>
            <div><p className="text-xs text-muted-foreground">Activities</p><p className="mt-1 font-medium">Personalized</p></div>
          </div>
        </div>
      </div>
    </div>
  </section>
);
