// frontend/features/sacred-place/WeatherSection.tsx
'use client';

import { useSacredPlaceDetail } from '@/hooks/useSacredPlaceDetail';
import type { DailyWeather } from '@/types/sacred-place-detail';
import { useRef, useState } from 'react';

const STEP_COUNT = 3;

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function formatWeekday(iso: string): string {
  const date = new Date(iso);
  return ['日', '月', '火', '水', '木', '金', '土'][date.getDay()];
}

interface DaySummaryCardProps {
  day: DailyWeather;
  onClick: () => void;
}

/** 1日分の天気カード（日付・アイコン・最高/最低気温）。常に同じ固定幅で表示する */
function DaySummaryCard({ day, onClick }: DaySummaryCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="border-gray-scale text-txt-main flex w-[72px] shrink-0 flex-col items-center gap-1 rounded-lg border bg-white px-2 py-3"
      data-testid="weather-day-button"
    >
      <span className="text-xs whitespace-nowrap">
        {formatShortDate(day.date)}（{formatWeekday(day.date)}）
      </span>
      <span className="text-2xl">{day.weatherIcon}</span>
      <span className="text-xs whitespace-nowrap">
        <span className="font-bold">{day.tempMax}°</span>
        <span className="opacity-70"> / {day.tempMin}°</span>
      </span>
    </button>
  );
}

interface WeatherWeekCarouselProps {
  days: DailyWeather[];
  onSelectDay: (date: string) => void;
}

/**
 * 7日間表示。
 */
function WeatherWeekCarousel({ days, onSelectDay }: WeatherWeekCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);

  const getStepTargets = (): number[] => {
    const el = scrollRef.current;
    if (!el) return Array(STEP_COUNT).fill(0);
    const maxScroll = el.scrollWidth - el.clientWidth;
    return Array.from({ length: STEP_COUNT }, (_, i) => (maxScroll * i) / (STEP_COUNT - 1));
  };

  const goToStep = (step: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(STEP_COUNT - 1, step));
    const targets = getStepTargets();
    el.scrollTo({ left: targets[clamped], behavior: 'smooth' });
    setActiveStep(clamped);
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const targets = getStepTargets();

    let closestStep = 0;
    let closestDistance = Infinity;
    targets.forEach((target, i) => {
      const distance = Math.abs(el.scrollLeft - target);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestStep = i;
      }
    });
    setActiveStep(closestStep);
  };

  return (
    <div>
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
        <button
          type="button"
          aria-label="前へ"
          onClick={() => goToStep(activeStep - 1)}
          disabled={activeStep === 0}
          className="border-gray-scale text-txt-main rounded-full border bg-white p-1.5 pb-3 shadow disabled:opacity-30"
          data-testid="weather-prev-button"
        >
          ‹
        </button>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex [scrollbar-width:none] gap-2 overflow-x-auto scroll-smooth [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          data-testid="weather-week-carousel"
        >
          {days.map((day) => (
            <DaySummaryCard key={day.date} day={day} onClick={() => onSelectDay(day.date)} />
          ))}
        </div>

        <button
          type="button"
          aria-label="次へ"
          onClick={() => goToStep(activeStep + 1)}
          disabled={activeStep === STEP_COUNT - 1}
          className="border-gray-scale text-txt-main rounded-full border bg-white p-1.5 pb-3 shadow disabled:opacity-30"
          data-testid="weather-next-button"
        >
          ›
        </button>
      </div>

      <div className="mt-4 flex justify-center gap-1.5" data-testid="weather-week-dots">
        {Array.from({ length: STEP_COUNT }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`表示位置${i + 1}へ移動`}
            onClick={() => goToStep(i)}
            className={[
              'h-1.5 w-1.5 rounded-full',
              i === activeStep ? 'bg-secondary' : 'bg-gray-scale',
            ].join(' ')}
          />
        ))}
      </div>
    </div>
  );
}

interface DayDetailProps {
  day: DailyWeather;
  onClose: () => void;
}

/** 1日詳細表示（気温・降水確率・風）。天気セクションの枠内だけで切り替わる */
function DayDetail({ day, onClose }: DayDetailProps) {
  return (
    <div data-testid="weather-day-detail">
      <button
        type="button"
        aria-label="閉じる"
        onClick={onClose}
        className="text-txt-main/70 hover:text-txt-main absolute top-1 right-3 text-2xl leading-none"
        data-testid="weather-day-detail-close"
      >
        ×
      </button>

      <div className="flex items-center gap-4">
        <span className="text-5xl">{day.weatherIcon}</span>
        <div>
          <p className="text-txt-main text-sm">
            {formatShortDate(day.date)}（{formatWeekday(day.date)}）
          </p>
          <p className="text-txt-main text-lg font-bold">{day.weatherLabel}</p>
        </div>
      </div>

      <dl className="text-txt-main mt-4 grid grid-cols-3 gap-3 text-center text-sm">
        <div>
          <dt className="text-txt-main/60 text-xs">気温</dt>
          <dd className="font-bold">
            {day.tempMax}° / {day.tempMin}°
          </dd>
        </div>
        <div>
          <dt className="text-txt-main/60 text-xs">降水確率</dt>
          <dd className="font-bold">{day.precipitationProbability}%</dd>
        </div>
        <div>
          <dt className="text-txt-main/60 text-xs">風</dt>
          <dd className="font-bold">
            {day.windDirection} {day.windSpeed}m/s
          </dd>
        </div>
      </dl>
    </div>
  );
}

interface WeatherSectionProps {
  siteId: string;
}

/**
 * 聖地情報詳細ページ上部の天気セクション。
 * デフォルトは7日間の簡易表示。いずれか1日をタップすると、
 * ページ遷移・モーダルを使わず、このセクションの枠内だけで1日分の詳細表示に切り替える。
 * 参照: ui-design-modal-detail-post.md 2-3 #2
 *
 * スマホ幅ではカルーセル（WeatherWeekCarousel）、PC幅では7日分をそのまま
 * 横並び表示する（PCは7日分が画面に収まるため、カルーセル自体が不要）。
 *
 * 天気セクション（<section>）自体を relative にし、1日詳細表示の閉じるボタン（×）は
 * その右上に絶対配置する。モーダルとは別の場所にあるコンポーネントなので、
 * モーダル側の座標をそのまま流用しないこと。
 */
export function WeatherSection({ siteId }: WeatherSectionProps) {
  const { detail, isLoading, errorMessage } = useSacredPlaceDetail(siteId);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  if (isLoading) {
    return (
      <section
        aria-label="天気"
        className="bg-gray-light w-full rounded-lg p-4"
        data-testid="weather-section"
      >
        <p className="text-txt-main/70 text-sm">天気情報を読み込み中...</p>
      </section>
    );
  }

  if (!detail) {
    return (
      <section
        aria-label="天気"
        className="bg-gray-light w-full rounded-lg p-4"
        data-testid="weather-section"
      >
        <p className="text-sm text-red-600">{errorMessage ?? '天気情報を取得できませんでした'}</p>
      </section>
    );
  }

  const selectedDay = detail.weather.find((day) => day.date === selectedDate) ?? null;

  return (
    <section
      aria-label="天気"
      className="bg-gray-light relative w-full rounded-lg p-4"
      data-testid="weather-section"
    >
      {selectedDay ? (
        <DayDetail day={selectedDay} onClose={() => setSelectedDate(null)} />
      ) : (
        <>
          <div className="sm:hidden">
            <WeatherWeekCarousel days={detail.weather} onSelectDay={setSelectedDate} />
          </div>
          <div className="hidden justify-between gap-2 sm:flex" data-testid="weather-week-list">
            {detail.weather.map((day) => (
              <DaySummaryCard key={day.date} day={day} onClick={() => setSelectedDate(day.date)} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
