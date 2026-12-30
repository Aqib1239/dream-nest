import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toIsoDay } from "../utils/api";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const DateRangePicker = ({ startDate, endDate, onChange, bookedDates = [] }) => {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const bookedRanges = useMemo(() => {
    return (bookedDates || [])
      .map((b) => ({
        start: b.startDate?.slice(0, 10),
        end: b.endDate?.slice(0, 10),
      }))
      .filter((b) => b.start && b.end);
  }, [bookedDates]);

  const isDateBooked = (iso) => bookedRanges.some((r) => iso >= r.start && iso < r.end);

  const rangeCrossesBooked = (startIso, endIso) =>
    bookedRanges.some((r) => r.start < endIso && r.end > startIso);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(viewYear, viewMonth, d));

  const handleSelectDay = (dateObj) => {
    const iso = toIsoDay(dateObj);
    if (!startDate || (startDate && endDate)) {
      onChange({ startDate: iso, endDate: "" });
      return;
    }
    if (iso <= startDate) {
      onChange({ startDate: iso, endDate: "" });
      return;
    }
    if (rangeCrossesBooked(startDate, iso)) {
      onChange({ startDate: iso, endDate: "" });
      return;
    }
    onChange({ startDate, endDate: iso });
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="drp">
      <div className="drp-head">
        <button type="button" className="drp-nav-btn" onClick={prevMonth} aria-label="Previous month">
          <ChevronLeft size={15} />
        </button>
        <span className="drp-month">{monthLabel}</span>
        <button type="button" className="drp-nav-btn" onClick={nextMonth} aria-label="Next month">
          <ChevronRight size={15} />
        </button>
      </div>

      <div className="drp-weekdays">
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="drp-days">
        {cells.map((dateObj, i) => {
          if (!dateObj) return <span key={`empty-${i}`} />;
          const iso = toIsoDay(dateObj);
          const isPast = dateObj < today;
          const booked = isDateBooked(iso);
          const isStart = iso === startDate;
          const isEnd = iso === endDate;
          const inRange = startDate && endDate && iso > startDate && iso < endDate;

          const classes = [
            "drp-day",
            isPast ? "past" : "",
            booked ? "booked" : "",
            isStart ? "start" : "",
            isEnd ? "end" : "",
            inRange ? "in-range" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <button
              key={iso}
              type="button"
              className={classes}
              disabled={isPast || booked}
              title={booked ? "Unavailable — existing request or booking" : iso}
              onClick={() => handleSelectDay(dateObj)}
            >
              {dateObj.getDate()}
            </button>
          );
        })}
      </div>

      {bookedRanges.length > 0 && (
        <p style={{ marginTop: 10, fontSize: "0.75rem", color: "var(--ink-muted)" }}>
          Crossed-out dates are already reserved or have pending requests.
        </p>
      )}
    </div>
  );
};

export default DateRangePicker;
