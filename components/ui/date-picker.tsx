"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Calendar } from "./calendar";
import { Popover, PopoverTrigger, PopoverContent } from "./popover";

interface DatePickerProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
}

export function DatePicker({ id, value, onChange }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  // Keep a calendar date in local time; UTC serialization can shift the chosen day.
  const selected = value ? new Date(value + "T12:00:00") : undefined;

  function selectDate(date: Date | undefined) {
    if (!date) return;
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    onChange(`${date.getFullYear()}-${month}-${day}`);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger id={id} className="filter-trigger" aria-label={id === "from" ? "From date" : "To date"}>
        {selected ? selected.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Pick a date"}
        <CalendarDays size={15}/>
      </PopoverTrigger>
      <PopoverContent align="start" className="filter-calendar">
        <Calendar mode="single" selected={selected} defaultMonth={selected} onSelect={selectDate}/>
      </PopoverContent>
    </Popover>
  );
}
