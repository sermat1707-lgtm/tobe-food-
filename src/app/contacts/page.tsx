"use client";
import { Clock, Instagram, MapPin, MessageCircle, Phone } from "@/components/icons";
import { useStore } from "@/components/store";

export default function ContactsPage() {
  const { settings: s, notify } = useStore();
  const d = 0.012;
  const map = `https://www.openstreetmap.org/export/embed.html?bbox=${s.lng - d * 1.6}%2C${s.lat - d}%2C${s.lng + d * 1.6}%2C${s.lat + d}&layer=mapnik&marker=${s.lat}%2C${s.lng}`;
  const rows = [
    { icon: MapPin, label: "Адрес", value: s.address },
    { icon: Phone, label: "Телефон", value: s.phone, href: s.phone ? `tel:${s.phone.replace(/[^\d+]/g, "")}` : "" },
    { icon: Clock, label: "График работы", value: s.hours },
  ];
  const social = [
    { label: "WhatsApp", url: s.whatsapp, icon: MessageCircle },
    { label: "Instagram", url: s.instagram, icon: Instagram },
  ];

  return (
    <div className="wrap pt-6">
      <h1 className="title mb-2">Контакты</h1>
      <p className="mb-6">{s.name}, {s.city}</p>
      <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          {rows.map(({ icon: Icon, label, value, href }) => (
            <div key={label} className="flex gap-3">
              <Icon className="mt-1 shrink-0 text-ember" aria-hidden />
              <div>
                <p className="font-bold">{label}</p>
                {href ? <a href={href} className="underline">{value}</a> : <p className={value ? "" : "text-smoke"}>{value || "Уточняется"}</p>}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-3">
            {social.map(({ label, url, icon: Icon }) =>
              url ? (
                <a key={label} href={url} target="_blank" rel="noreferrer" className="btn-dark"><Icon size={20} /> {label}</a>
              ) : (
                <button key={label} type="button" className="btn-line" onClick={() => notify(`Ссылка на ${label} скоро появится`)}><Icon size={20} /> {label}</button>
              ),
            )}
          </div>
          <a className="inline-block font-bold text-ember underline" target="_blank" rel="noreferrer" href={`https://2gis.kz/geo/${s.lng},${s.lat}`}>Построить маршрут в 2ГИС</a>
        </div>
        <iframe title="Карта: где находится TOBE FOOD" src={map} loading="lazy" className="h-96 w-full rounded-3xl border border-coal/10" />
      </div>
    </div>
  );
}
