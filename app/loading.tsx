import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <main className="w-full min-h-[calc(100vh-4rem)]">
      {/* Hero Skeleton */}
      <section className="w-full border-b bg-gradient-to-b from-muted/50 via-background to-background">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-4 w-20" />
              </div>
              <div className="space-y-2.5">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-4/5" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-3/4" />
              </div>
              <div className="flex gap-3 pt-2">
                <Skeleton className="h-11 w-36 rounded-md" />
                <Skeleton className="h-11 w-36 rounded-md" />
              </div>
            </div>
            <div className="lg:col-span-6">
              <Skeleton className="w-full aspect-[16/10] rounded-2xl" />
            </div>
          </div>
        </div>
      </section>

      {/* Latest Posts Grid Skeleton */}
      <section className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-8">
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-card overflow-hidden">
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="p-5 space-y-3">
                <div className="flex gap-3">
                  <Skeleton className="h-3.5 w-16" />
                  <Skeleton className="h-3.5 w-20" />
                </div>
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
