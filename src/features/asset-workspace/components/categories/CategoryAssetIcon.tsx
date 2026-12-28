import {
  AirVent, AlarmSmoke, Armchair, ArrowUpDown, BatteryCharging, Bike, Boxes, Building2, Bus, Camera, Car, Cctv,
  DoorOpen, Drill, Droplets, EthernetPort, Fan, FingerprintPattern, FireExtinguisher, Forklift, Gauge, Grid3x3,
  Hammer, HardDrive, Keyboard, KeyRound, LampDesk, Laptop, Lightbulb, Lock, Mic, Monitor, MonitorSpeaker,
  Motorbike, Mouse, Package, PcCase, Phone, Plug, Printer, Projector, Refrigerator, Router, ScanLine, Server,
  Siren, Smartphone, Sofa, SolarPanel, Speaker, Stethoscope, Tablet, Tag, Thermometer, Truck, Tv, UtilityPole,
  Van, Wifi, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";
import { categoryIconOption, type CategoryIconKey } from "../../domain/category-icons";

// Imported by name, so only these icons are in the bundle and they draw with the page, without a request.
const icons: Record<CategoryIconKey, LucideIcon> = {
  monitor: Monitor, tv: Tv, projector: Projector, tablet: Tablet, smartphone: Smartphone,
  "monitor-speaker": MonitorSpeaker, "grid-3x3": Grid3x3, laptop: Laptop, "pc-case": PcCase, server: Server,
  router: Router, "ethernet-port": EthernetPort, wifi: Wifi, "hard-drive": HardDrive, printer: Printer,
  "scan-line": ScanLine, keyboard: Keyboard, mouse: Mouse, phone: Phone, cctv: Cctv, camera: Camera,
  lock: Lock, "key-round": KeyRound, fingerprint: FingerprintPattern, "door-open": DoorOpen,
  "fire-extinguisher": FireExtinguisher, "alarm-smoke": AlarmSmoke, siren: Siren, "building-2": Building2,
  "arrow-up-down": ArrowUpDown, "air-vent": AirVent, fan: Fan, thermometer: Thermometer, zap: Zap,
  "battery-charging": BatteryCharging, lightbulb: Lightbulb, plug: Plug, "solar-panel": SolarPanel,
  droplets: Droplets, "utility-pole": UtilityPole, refrigerator: Refrigerator, car: Car, truck: Truck,
  van: Van, motorbike: Motorbike, bus: Bus, bike: Bike, forklift: Forklift, armchair: Armchair, sofa: Sofa,
  "lamp-desk": LampDesk, wrench: Wrench, hammer: Hammer, drill: Drill, speaker: Speaker, mic: Mic,
  gauge: Gauge, stethoscope: Stethoscope, boxes: Boxes, tag: Tag,
};

/** The icon chosen for a category; a box when none is chosen or this version does not know the name. Decorative. */
export function CategoryAssetIcon({ iconKey, className }: { iconKey: string | null | undefined; className?: string }) {
  const option = categoryIconOption(iconKey);
  const Icon = option ? icons[option.key] : Package;
  return (
    <Icon
      aria-hidden="true"
      className={className}
    />
  );
}
