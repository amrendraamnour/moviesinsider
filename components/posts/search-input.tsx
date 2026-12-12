"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";

export function SearchInput({ defaultValue }: { defaultValue?: string }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const [value, setValue] = React.useState(defaultValue || "");

  React.useEffect(() => {
    setValue(defaultValue || "");
  }, [defaultValue]);

  const updateSearch = React.useCallback(
    (term: string) => {
      const params = new URLSearchParams(searchParams);
      params.delete("page");
      if (term.trim()) {
        params.set("search", term.trim());
      } else {
        params.delete("search");
      }
      const qs = params.toString();
      replace(`${pathname}${qs ? `?${qs}` : ""}`);
    },
    [pathname, replace, searchParams]
  );

  const handleSearch = useDebouncedCallback((term: string) => {
    updateSearch(term);
  }, 300);

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
      <Input
        type="text"
        name="search"
        placeholder="Search posts..."
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          setValue(next);
          handleSearch(next);
        }}
        className="pl-9 pr-8"
        aria-label="Search posts"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            updateSearch("");
          }}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
