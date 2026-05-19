'use client';
import Sidebar from '@/components/Sidebar';
import Map from '@/components/Map';
import AlertPanel from '@/components/AlertPanel';

export default function HomePage() {
  return (
    <div className="grid grid-cols-[320px_1fr_320px] h-full">
      <Sidebar />
      <Map />
      <AlertPanel />
    </div>
  );
}
