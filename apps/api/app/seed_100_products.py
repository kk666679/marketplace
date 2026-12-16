#!/usr/bin/env python3
"""
Seed 100 unique smart-home / smart-device products.

Run:
    python -m app.seed_100_products

Guarantees:
- Exactly 100 products.
- Unique product IDs, names, descriptions, SKUs, and image URLs.
- Idempotent: re-running does not create duplicates.
- Validates catalog integrity before any DB writes.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

from dotenv import load_dotenv

_API_DIR = Path(__file__).resolve().parents[1]  # apps/api
_ROOT = Path(__file__).resolve().parents[3]    # repo root
# Load env files (same precedence as app.main: api/.env, root .env.local, root .env).
# load_dotenv does not override already-set environment variables.
load_dotenv(_API_DIR / ".env")
load_dotenv(_ROOT / ".env.local")
load_dotenv(_ROOT / ".env")

from sqlmodel import Session, select

from .db import engine, init_db
from .models import Product
from .seller import Seller

SELLER_ID = "seller_demo"
SELLER_NAME = "Demo Seller"
CATALOG_VERSION = "2026-12"
IMAGE_BASE = "https://images.unsplash.com/"
EXPECTED_PRODUCT_COUNT = 100


@dataclass(frozen=True)
class ProductSeed:
    id: str
    sku: str
    name: str
    brand: str
    category: str
    price_cents: int
    stock: int
    image_id: str
    summary: str
    features: tuple[str, ...]
    trend: str

    @property
    def image_url(self) -> str:
        return f"{IMAGE_BASE}{self.image_id}?w=800&q=80&auto=format&fit=crop"

    @property
    def description(self) -> str:
        feature_text = "; ".join(self.features)
        return (
            f"{self.summary} "
            f"Key features: {feature_text}. "
            f"2026 trend focus: {self.trend}. "
            f"Brand: {self.brand}. SKU: {self.sku}. Catalog: {CATALOG_VERSION}."
        )

    def as_product(self) -> Product:
        return Product(
            id=self.id,
            seller_id=SELLER_ID,
            name=self.name,
            description=self.description,
            category=self.category,
            price_cents=self.price_cents,
            stock=self.stock,
            image_url=self.image_url,
            availability="in_stock" if self.stock > 0 else "out_of_stock",
            active=True,
        )


def _p(
    index: int,
    *,
    sku: str,
    name: str,
    brand: str,
    category: str,
    price_cents: int,
    stock: int,
    image_id: str,
    summary: str,
    features: tuple[str, ...],
    trend: str,
) -> ProductSeed:
    return ProductSeed(
        id=f"p_smart_{index:03d}",
        sku=sku,
        name=name,
        brand=brand,
        category=category,
        price_cents=price_cents,
        stock=stock,
        image_id=image_id,
        summary=summary,
        features=features,
        trend=trend,
    )


# 100 unique smart-home / smart-device products (Dec 2026 trends).
# Each record uses a unique Unsplash photo ID for a distinct, relevant image.
PRODUCTS: tuple[ProductSeed, ...] = (
    _p(1, sku="SMRT-AUD-001", name="AetherSound Orbit Spatial Speaker", brand="AetherSound", category="smart_audio", price_cents=34900, stock=28, image_id="photo-1545454675-3531b543be5d", summary="A room-adaptive smart speaker that calibrates spatial audio to your layout in real time.", features=("Matter over Thread", "beamforming microphones", "Dolby Atmos tuning", "local voice processing"), trend="privacy-first voice assistants with edge AI"),
    _p(2, sku="SMRT-AUD-002", name="Sonara Pulse ANC Earbuds", brand="Sonara", category="smart_audio", price_cents=22900, stock=60, image_id="photo-1590658268037-6bf12165a8df", summary="Adaptive ANC earbuds that adjust noise profiles based on your environment and ear fit.", features=("adaptive ANC", "multipoint Bluetooth 5.4", "wireless charging case", "conversation transparency mode"), trend="personal audio tuned by on-device AI"),
    _p(3, sku="SMRT-AUD-003", name="LumaTone Studio Monitor Headphones", brand="LumaTone", category="smart_audio", price_cents=29900, stock=34, image_id="photo-1505740420928-5e560c06d30e", summary="Wireless studio headphones with lossless audio and hearing-safe listening insights.", features=("lossless LE Audio", "40-hour battery", "sound exposure tracking", "USB-C fast charge"), trend="health-aware personal listening"),
    _p(4, sku="SMRT-AUD-004", name="VibeArc Portable Smart Speaker", brand="VibeArc", category="smart_audio", price_cents=17900, stock=45, image_id="photo-1608043152269-423dbba4e7e1", summary="A rugged portable speaker with AI sound balancing for indoor and outdoor spaces.", features=("IP67 water resistance", "18-hour playtime", "stereo pairing", "USB-C power bank mode"), trend="durable connected audio for flexible living"),
    _p(5, sku="SMRT-AUD-005", name="EchoWeave Soundbar 5.1.2", brand="EchoWeave", category="smart_audio", price_cents=69900, stock=16, image_id="photo-1543512214-318c7553f230", summary="A slim smart soundbar that auto-tunes height channels for cinematic home theater audio.", features=("Dolby Atmos 5.1.2", "room calibration mic", "eARC HDMI", "voice assistant handoff"), trend="immersive living-room audio with simple setup"),
    _p(6, sku="SMRT-AUD-006", name="QuietNest Sleep Sound Hub", brand="QuietNest", category="smart_audio", price_cents=12900, stock=52, image_id="photo-1518444065439-e933c06ce9cd", summary="A bedside sound hub that blends adaptive soundscapes with sleep routine automation.", features=("adaptive soundscapes", "sunrise alarm sync", "Matter compatibility", "night-light ring"), trend="sleep tech integrated into smart bedrooms"),
    _p(7, sku="SMRT-AUD-007", name="PodiumCast USB-C Broadcast Mic", brand="PodiumCast", category="smart_audio", price_cents=15900, stock=40, image_id="photo-1590602847861-f357a9332bbc", summary="A broadcast microphone with real-time noise suppression for streaming and calls.", features=("AI noise suppression", "24-bit/96kHz capture", "tap-to-mute", "zero-latency monitoring"), trend="creator-grade audio for hybrid work"),
    _p(8, sku="SMRT-DISP-008", name="HearthView 15 Smart Family Hub", brand="HearthView", category="smart_displays", price_cents=32900, stock=22, image_id="photo-1558089687-f282ffcbc126", summary="A wall or counter smart display for calendars, video calls, and home controls.", features=("15-inch anti-glare screen", "Matter controller", "face-recognition profiles", "physical camera shutter"), trend="centralized household command centers"),
    _p(9, sku="SMRT-DISP-009", name="GlanceBoard Kitchen Display 10", brand="GlanceBoard", category="smart_displays", price_cents=24900, stock=30, image_id="photo-1586953208448-b95a79798f07", summary="A kitchen-ready smart display that shows recipes, timers, and appliance status at a glance.", features=("10-inch touch display", "steam-resistant front", "voice-guided recipes", "smart appliance dashboard"), trend="context-aware kitchen assistants"),
    _p(10, sku="SMRT-DISP-010", name="FrameHub Ambient Control Panel", brand="FrameHub", category="smart_displays", price_cents=19900, stock=38, image_id="photo-1517059224940-d4af9eec41b7", summary="A low-profile wall panel that unifies lighting, climate, and security controls.", features=("edge-mounted touch panel", "presence wake", "Matter/Thread support", "scene shortcuts"), trend="dedicated smart-home control surfaces"),
    _p(11, sku="SMRT-LITE-011", name="HaloBeam A19 Smart Bulb 2-Pack", brand="HaloBeam", category="smart_lighting", price_cents=3900, stock=120, image_id="photo-1493612276216-ee3925520721", summary="Color-tunable smart bulbs that automate circadian lighting schedules.", features=("16M colors", "circadian scheduling", "Matter over Wi-Fi", "no hub required"), trend="human-centric circadian lighting"),
    _p(12, sku="SMRT-LITE-012", name="LumaStrip Gradient Lightstrip 5m", brand="LumaStrip", category="smart_lighting", price_cents=8900, stock=70, image_id="photo-1565849904461-04a58ad377e0", summary="A gradient lightstrip with segment control for ambient and media-sync lighting.", features=("addressable segments", "music sync", "Matter support", "cut-to-fit design"), trend="immersive ambient room lighting"),
    _p(13, sku="SMRT-LITE-013", name="GlowPath Outdoor Path Lights 4-Pack", brand="GlowPath", category="smart_lighting", price_cents=14900, stock=44, image_id="photo-1558618666-fcd25c85cd64", summary="Low-voltage smart path lights that adapt brightness to motion and schedules.", features=("IP65 weatherproof", "motion-triggered dimming", "solar assist option", "app scenes"), trend="connected outdoor safety lighting"),
    _p(14, sku="SMRT-LITE-014", name="AuroraPanel Wall Light Tiles 6-Pack", brand="AuroraPanel", category="smart_lighting", price_cents=21900, stock=26, image_id="photo-1550684848-fac1c5b4e853", summary="Modular wall light tiles that create animated scenes and functional accent lighting.", features=("modular hex layout", "touch-reactive panels", "Thread border router ready", "music visualizer"), trend="personalized modular lighting decor"),
    _p(15, sku="SMRT-LITE-015", name="BeamSense Motion Night Light", brand="BeamSense", category="smart_lighting", price_cents=2900, stock=140, image_id="photo-1494438639946-1ebd1d20bf85", summary="A plug-in night light with mmWave presence sensing for gentle hallway guidance.", features=("mmWave presence sensor", "adaptive warm dimming", "Matter support", "power-fail memory"), trend="low-glare safety lighting with presence sensing"),
    _p(16, sku="SMRT-LITE-016", name="SkyLoom Smart Ceiling Light Pro", brand="SkyLoom", category="smart_lighting", price_cents=17900, stock=33, image_id="photo-1524484485831-a92ffc0de03f", summary="A ceiling fixture that simulates natural daylight cycles for healthier indoor routines.", features=("tunable white 2200K-6500K", "sunrise/sunset mode", "Matter/Thread", "flicker-free driver"), trend="circadian ceiling lighting for wellness homes"),
    _p(17, sku="SMRT-LITE-017", name="DeskGlow Focus Lamp", brand="DeskGlow", category="smart_lighting", price_cents=11900, stock=48, image_id="photo-1507473885765-e6ed057f782c", summary="A desk lamp that auto-adjusts brightness and color temperature for focused work.", features=("auto-illuminance sensor", "focus timer mode", "Qi charging base", "USB-C port"), trend="adaptive task lighting for hybrid workspaces"),
    _p(18, sku="SMRT-LITE-018", name="VerandaLite Smart String Lights", brand="VerandaLite", category="smart_lighting", price_cents=9900, stock=58, image_id="photo-1513506003901-1e6a229e2d15", summary="Weatherproof smart string lights with scene scheduling for patios and balconies.", features=("IP65 rated", "scene scheduling", "voice control", "low-voltage adapter"), trend="smart outdoor ambiance for small spaces"),
    _p(19, sku="SMRT-SEC-019", name="SentinelCam 2K Indoor Camera", brand="SentinelCam", category="smart_security", price_cents=7900, stock=64, image_id="photo-1557862921-37829c790f19", summary="An indoor security camera with on-device person and pet detection.", features=("2K HDR video", "on-device AI detection", "physical privacy shutter", "two-way audio"), trend="privacy-first indoor monitoring"),
    _p(20, sku="SMRT-SEC-020", name="PerimeterCam Wire-Free Outdoor Camera", brand="PerimeterCam", category="smart_security", price_cents=14900, stock=41, image_id="photo-1557597774-9d273605dfa9", summary="A wire-free outdoor camera with color night vision and smart package alerts.", features=("2K color night vision", "wire-free battery", "package detection", "siren and spotlight"), trend="proactive perimeter security"),
    _p(21, sku="SMRT-SEC-021", name="DoorSight Video Doorbell Pro", brand="DoorSight", category="smart_security", price_cents=18900, stock=36, image_id="photo-1496368077930-c1e31b4e5b44", summary="A wired video doorbell with head-to-toe view and real-time visitor alerts.", features=("1536p HDR video", "package detection", "two-way talk with quick replies", "dual-band Wi-Fi"), trend="smarter front-door awareness"),
    _p(22, sku="SMRT-SEC-022", name="LockSure Matter Smart Deadbolt", brand="LockSure", category="smart_security", price_cents=21900, stock=29, image_id="photo-1558002038-1055907df827", summary="A smart deadbolt with keypad, app, and home key support for keyless entry.", features=("Matter over Thread", "auto-lock", "guest access codes", "tamper alerts"), trend="interoperable smart access control"),
    _p(23, sku="SMRT-SEC-023", name="EntryKey Fingerprint Smart Lock", brand="EntryKey", category="smart_security", price_cents=24900, stock=24, image_id="photo-1582139329536-e7284fece509", summary="A fingerprint-first smart lock that unlocks in under a second for trusted household members.", features=("fingerprint sensor", "PIN keypad", "Matter support", "rechargeable battery"), trend="biometric home entry"),
    _p(24, sku="SMRT-SEC-024", name="SafeSense Entry Sensor 3-Pack", brand="SafeSense", category="smart_security", price_cents=5900, stock=88, image_id="photo-1595246140625-573b715d11dc", summary="Slim contact sensors that monitor doors and windows and trigger automations.", features=("Thread connectivity", "long-life battery", "tamper detection", "instant open/close alerts"), trend="discreet whole-home sensing"),
    _p(25, sku="SMRT-SEC-025", name="MotionIQ mmWave Presence Sensor", brand="MotionIQ", category="smart_security", price_cents=6900, stock=75, image_id="photo-1580894732444-8ecded7900cd", summary="A mmWave presence sensor that detects occupancy even when people are still.", features=("mmWave radar", "ambient light sensor", "Matter over Thread", "compact ceiling/wall mount"), trend="presence-driven automation beyond motion PIR"),
    _p(26, sku="SMRT-SEC-026", name="AlarmCore Smart Home Siren", brand="AlarmCore", category="smart_security", price_cents=7900, stock=47, image_id="photo-1593113598332-cd288d649433", summary="An indoor smart siren that pairs with sensors for audible and visual alerts.", features=("105 dB siren", "LED strobe", "Matter support", "battery backup"), trend="connected deterrence and alerting"),
    _p(27, sku="SMRT-SEC-027", name="LeakGuard Water Sensor 2-Pack", brand="LeakGuard", category="smart_security", price_cents=4900, stock=96, image_id="photo-1585704032915-c3400ca199e7", summary="Compact leak detectors that send instant alerts at the first sign of water.", features=("probe + surface detection", "loud local alarm", "Thread connectivity", "IP67 housing"), trend="preventive home-damage monitoring"),
    _p(28, sku="SMRT-CLIM-028", name="ClimaSense Learning Thermostat", brand="ClimaSense", category="smart_climate", price_cents=24900, stock=32, image_id="photo-1545259741-2ea3ebf61fa3", summary="A learning thermostat that optimizes comfort and energy use from your routines.", features=("adaptive scheduling", "Matter support", "energy reports", "remote room sensors ready"), trend="AI-optimized home energy comfort"),
    _p(29, sku="SMRT-CLIM-029", name="BreezeMind Room Sensor 2-Pack", brand="BreezeMind", category="smart_climate", price_cents=7900, stock=67, image_id="photo-1545259742-b4fd8fea67e4", summary="Room sensors that balance hot and cold spots by feeding live temperature data to your thermostat.", features=("temperature and occupancy sensing", "Thread radio", "e-ink status display", "magnetic mount"), trend="room-level climate balancing"),
    _p(30, sku="SMRT-CLIM-030", name="PureBreeze HEPA Air Purifier", brand="PureBreeze", category="smart_climate", price_cents=32900, stock=21, image_id="photo-1585771724684-38269d6639fd", summary="A smart HEPA air purifier that reacts to PM2.5, VOCs, and pollen in real time.", features=("H13 HEPA filtration", "laser particle sensor", "auto mode", "air quality history"), trend="data-driven indoor air quality"),
    _p(31, sku="SMRT-CLIM-031", name="AirScope Indoor Air Quality Monitor", brand="AirScope", category="smart_climate", price_cents=14900, stock=54, image_id="photo-1497366216548-37526070297c", summary="A desktop air quality monitor that tracks CO2, PM2.5, humidity, and VOCs.", features=("CO2 NDIR sensor", "PM2.5 and VOC tracking", "Matter export", "trend graphs"), trend="healthy-home environmental sensing"),
    _p(32, sku="SMRT-CLIM-032", name="HeatFlow Smart Radiator Valve", brand="HeatFlow", category="smart_climate", price_cents=8900, stock=63, image_id="photo-1521207418485-99c705420785", summary="A smart radiator valve that delivers per-room heating schedules and open-window detection.", features=("per-room scheduling", "open-window detection", "Thread connectivity", "tool-free install"), trend="zoned heating for energy savings"),
    _p(33, sku="SMRT-CLIM-033", name="CoolWave Smart Tower Fan", brand="CoolWave", category="smart_climate", price_cents=19900, stock=27, image_id="photo-1618941716939-553df3c6c278", summary="A quiet tower fan that auto-adjusts airflow based on room temperature and occupancy.", features=("temperature auto mode", "whisper-quiet motor", "oscillation control", "voice/app control"), trend="adaptive comfort with lower energy use"),
    _p(34, sku="SMRT-CLIM-034", name="MistyBloom Smart Humidifier", brand="MistyBloom", category="smart_climate", price_cents=12900, stock=49, image_id="photo-1498049794561-7780e7231661", summary="A smart humidifier that maintains target humidity with automatic shutoff and scheduling.", features=("target humidity control", "top-fill tank", "UV-C water treatment", "sleep mode"), trend="connected respiratory comfort"),
    _p(35, sku="SMRT-CLIM-035", name="DryAir Smart Dehumidifier", brand="DryAir", category="smart_climate", price_cents=27900, stock=18, image_id="photo-1600585154340-be6161a56a0c", summary="A compact dehumidifier that prevents mold with smart humidity alerts and auto-drain support.", features=("humidity target control", "continuous drain option", "energy monitoring", "app alerts"), trend="mold prevention through smart monitoring"),
    _p(36, sku="SMRT-CLIM-036", name="VentIQ Smart Air Vent", brand="VentIQ", category="smart_climate", price_cents=10900, stock=57, image_id="photo-1581092160562-40aa08e78837", summary="A smart vent that balances airflow room by room for even heating and cooling.", features=("pressure-aware balancing", "temperature sensor", "Matter integration", "battery powered"), trend="room-by-room airflow optimization"),
    _p(37, sku="SMRT-ENER-037", name="WattWise Home Energy Monitor", brand="WattWise", category="smart_energy", price_cents=19900, stock=39, image_id="photo-1473341304170-971dccb5ac1e", summary="A whole-home energy monitor that identifies appliance usage in real time.", features=("circuit-level insights", "real-time watt tracking", "solar net metering", "exportable reports"), trend="real-time home energy intelligence"),
    _p(38, sku="SMRT-ENER-038", name="GridPilot Smart EV Charger 48A", brand="GridPilot", category="smart_energy", price_cents=59900, stock=14, image_id="photo-1593941707882-a5bba14938c7", summary="A Level 2 smart EV charger that schedules charging around off-peak rates.", features=("48A Level 2", "dynamic load balancing", "OCPP support", "outdoor rated enclosure"), trend="smart EV charging and load management"),
    _p(39, sku="SMRT-ENER-039", name="SunLink Solar Gateway Monitor", brand="SunLink", category="smart_energy", price_cents=22900, stock=23, image_id="photo-1509391366360-2e959784a276", summary="A solar gateway that tracks production, storage, and household consumption from one app.", features=("inverter integration", "battery status tracking", "grid import/export view", "alerts on faults"), trend="home solar visibility and control"),
    _p(40, sku="SMRT-ENER-040", name="CurrentTap Smart Plug 4-Pack", brand="CurrentTap", category="smart_energy", price_cents=4900, stock=110, image_id="photo-1609091839311-d5365f9ff1c5", summary="Compact smart plugs with energy monitoring for automating everyday devices.", features=("energy metering", "Matter over Wi-Fi", "overload protection", "compact side-by-side fit"), trend="appliance-level energy tracking"),
    _p(41, sku="SMRT-ENER-041", name="PowerStrip IQ Surge Protector", brand="PowerStripIQ", category="smart_energy", price_cents=6900, stock=72, image_id="photo-1583863788434-e58a36330cf0", summary="A smart surge protector that monitors per-outlet usage and eliminates standby waste.", features=("6 smart outlets", "per-outlet metering", "surge protection", "voice control"), trend="standby power reduction"),
    _p(42, sku="SMRT-ENER-042", name="ThermoSave Smart Water Heater Controller", brand="ThermoSave", category="smart_energy", price_cents=15900, stock=26, image_id="photo-1504328345606-18bbc8c9d7d1", summary="A controller that schedules water heating around usage patterns to cut energy waste.", features=("usage-based scheduling", "leak temperature alerts", "utility rate optimization", "remote boost mode"), trend="intelligent water-heating efficiency"),
    _p(43, sku="SMRT-ENER-043", name="RainWise Smart Irrigation Controller", brand="RainWise", category="smart_energy", price_cents=17900, stock=31, image_id="photo-1416879595882-3373a0480b5b", summary="A weather-aware irrigation controller that waters only when your yard actually needs it.", features=("hyperlocal weather skips", "8-zone control", "flow monitoring", "app scheduling"), trend="water conservation through smart automation"),
    _p(44, sku="SMRT-ENER-044", name="PoolSense Smart Pool Monitor", brand="PoolSense", category="smart_energy", price_cents=24900, stock=17, image_id="photo-1576013551627-0cc20b96c2a7", summary="A floating smart monitor that tracks pool chemistry and temperature continuously.", features=("pH/ORP/temp sensing", "treatment recommendations", "solar powered", "seasonal history"), trend="connected outdoor maintenance"),
    _p(45, sku="SMRT-ROBO-045", name="SweepAI Lidar Robot Vacuum", brand="SweepAI", category="smart_cleaning", price_cents=49900, stock=19, image_id="photo-1526738549149-8e07eca6c147", summary="A lidar robot vacuum that maps rooms precisely and avoids obstacles with AI vision.", features=("LiDAR navigation", "AI obstacle avoidance", "carpet boost", "self-empty ready dock"), trend="AI navigation for autonomous cleaning"),
    _p(46, sku="SMRT-ROBO-046", name="MopFlow Self-Wash Robot Mop", brand="MopFlow", category="smart_cleaning", price_cents=64900, stock=12, image_id="photo-1518770660439-4636190af475", summary="A robot mop with a self-wash dock that keeps pads clean between rooms.", features=("self-wash dock", "edge mopping", "no-go zones", "hard-floor care modes"), trend="hands-off floor care automation"),
    _p(47, sku="SMRT-ROBO-047", name="DustSense Cordless Smart Vacuum", brand="DustSense", category="smart_cleaning", price_cents=39900, stock=25, image_id="photo-1558317374-067fb5f30001", summary="A cordless vacuum that auto-adjusts suction based on detected debris levels.", features=("particle-sensing suction", "LCD run-time display", "HEPA filtration", "60-minute battery"), trend="sensor-driven cleaning performance"),
    _p(48, sku="SMRT-ROBO-048", name="LawnPilot Boundary-Free Robot Mower", brand="LawnPilot", category="smart_cleaning", price_cents=129900, stock=8, image_id="photo-1558904541-efa843a96f01", summary="A boundary-wire-free robot mower that maps your lawn with vision and GPS.", features=("RTK + vision mapping", "no perimeter wire", "rain sensing", "multi-zone scheduling"), trend="autonomous outdoor robotics"),
    _p(49, sku="SMRT-ROBO-049", name="ClearView Smart Window Cleaning Robot", brand="ClearView", category="smart_cleaning", price_cents=29900, stock=20, image_id="photo-1620712943543-bcc4688e7485", summary="A window-cleaning robot that plans paths for streak-free glass on large panes.", features=("path planning", "edge detection", "safety tether", "remote control"), trend="robotics for hard-to-reach chores"),
    _p(50, sku="SMRT-ROBO-050", name="BinBot Self-Sealing Smart Trash Can", brand="BinBot", category="smart_cleaning", price_cents=14900, stock=34, image_id="photo-1532996122724-e3c354a0b15b", summary="A motion-sensor trash can that seals and replaces bags hands-free.", features=("motion lid", "self-sealing bags", "odor filter", "rechargeable battery"), trend="touchless hygiene in the kitchen"),
    _p(51, sku="SMRT-KITC-051", name="BrewLogic Connected Coffee Maker", brand="BrewLogic", category="smart_kitchen", price_cents=24900, stock=28, image_id="photo-1495474472287-4d71bcdd2085", summary="A connected coffee maker that schedules brews and dials in strength to your taste.", features=("brew scheduling", "strength profiles", "auto keep-warm", "voice start"), trend="personalized morning routines"),
    _p(52, sku="SMRT-KITC-052", name="ChefScale Precision Nutrition Scale", brand="ChefScale", category="smart_kitchen", price_cents=7900, stock=66, image_id="photo-1490645935967-10de6ba17061", summary="A smart kitchen scale that logs nutrition and guides portion sizes in real time.", features=("0.1g precision", "nutrition logging", "recipe scaling", "USB-C rechargeable"), trend="data-driven nutrition at home"),
    _p(53, sku="SMRT-KITC-053", name="OvenEye Smart Air Fryer Oven", brand="OvenEye", category="smart_kitchen", price_cents=27900, stock=24, image_id="photo-1556909114-f6e7ad7d3136", summary="A smart air fryer oven with a guided cook camera and doneness alerts.", features=("internal cook camera", "guided recipes", "multi-rack cooking", "smoke control"), trend="AI-guided countertop cooking"),
    _p(54, sku="SMRT-KITC-054", name="FridgeSense Food Tracker Cam", brand="FridgeSense", category="smart_kitchen", price_cents=12900, stock=37, image_id="photo-1584568694244-14fbdf83bd30", summary="A fridge camera that recognizes items and reminds you before food expires.", features=("food recognition", "expiry reminders", "door-open alerts", "shared family list"), trend="food-waste reduction with vision AI"),
    _p(55, sku="SMRT-KITC-055", name="HydraPure Under-Sink Smart Filter", brand="HydraPure", category="smart_kitchen", price_cents=21900, stock=32, image_id="photo-1564419320461-6870880221ad", summary="An under-sink filter that tracks water quality and filter life in the app.", features=("TDS monitoring", "filter-life tracking", "leak detection", "tool-free cartridge swap"), trend="connected water quality monitoring"),
    _p(56, sku="SMRT-KITC-056", name="SteamChef Smart Combi Oven", brand="SteamChef", category="smart_kitchen", price_cents=49900, stock=11, image_id="photo-1484154218962-a197022b5858", summary="A countertop combi oven that combines steam and convection with guided cooking.", features=("steam + convection", "probe thermometer", "auto programs", "remote preheat"), trend="restaurant techniques for home cooks"),
    _p(57, sku="SMRT-KITC-057", name="PanPerfect Smart Induction Cooktop", brand="PanPerfect", category="smart_kitchen", price_cents=34900, stock=16, image_id="photo-1556911220-e15b29be8c8f", summary="A portable induction cooktop that holds exact temperatures for precise cooking.", features=("1-degree temp control", "pan detection", "recipe sync", "child lock"), trend="precision cooking with connected control"),
    _p(58, sku="SMRT-KITC-058", name="SpiceVault Smart Dispenser", brand="SpiceVault", category="smart_kitchen", price_cents=9900, stock=43, image_id="photo-1506368249639-73a05d6f6488", summary="A smart spice dispenser that measures perfect pinches and tracks pantry inventory.", features=("auto-measure dispense", "inventory tracking", "recipe integration", "airtight pods"), trend="organized smart pantry management"),
    _p(59, sku="SMRT-ENT-059", name="StreamBeam 4K Smart Projector", brand="StreamBeam", category="smart_entertainment", price_cents=89900, stock=13, image_id="photo-1478720568477-152d9b164e26", summary="A 4K smart projector with auto-focus and ambient-light adaptation for movie nights.", features=("4K HDR", "auto keystone/focus", "built-in streaming OS", "low-latency game mode"), trend="flexible big-screen home cinema"),
    _p(60, sku="SMRT-ENT-060", name="GameDock Cloud Console Hub", brand="GameDock", category="smart_entertainment", price_cents=19900, stock=35, image_id="photo-1593305841991-05c297ba4575", summary="A compact cloud-gaming hub that streams AAA titles to any TV with low latency.", features=("Wi-Fi 6E", "Bluetooth controller pairing", "4K 60fps streaming", "voice launcher"), trend="cloud gaming in the living room"),
    _p(61, sku="SMRT-ENT-061", name="LumaCast HDMI Streaming Stick 4K", brand="LumaCast", category="smart_entertainment", price_cents=6900, stock=90, image_id="photo-1593359677879-a4bb92f829d1", summary="A 4K streaming stick with a universal voice remote and smart-home control shortcuts.", features=("4K HDR streaming", "universal voice remote", "Matter quick controls", "private listening mode"), trend="unified media and home control"),
    _p(62, sku="SMRT-ENT-062", name="MuseFrame Digital Art Display 27", brand="MuseFrame", category="smart_entertainment", price_cents=59900, stock=10, image_id="photo-1513519245088-0e12902e5a38", summary="A matte art display that rotates curated artwork and personal photos with gallery quality.", features=("matte anti-glare panel", "motion-activated display", "artist marketplace", "scheduled playlists"), trend="ambient digital art in smart homes"),
    _p(63, sku="SMRT-ENT-063", name="RetroWave Smart Vinyl Player", brand="RetroWave", category="smart_entertainment", price_cents=32900, stock=18, image_id="photo-1461360370896-922624d12aa1", summary="A connected turntable that streams vinyl to multi-room speakers while preserving analog sound.", features=("multi-room streaming", "built-in preamp", "Bluetooth output", "auto-stop tonearm"), trend="analog media bridged to smart audio"),
    _p(64, sku="SMRT-WEAR-064", name="PulseRing Health Smart Ring", brand="PulseRing", category="smart_wearables", price_cents=29900, stock=42, image_id="photo-1617043786394-f977fa12eddf", summary="A titanium smart ring that tracks sleep, readiness, and heart health discreetly.", features=("sleep staging", "continuous heart rate", "7-day battery", "water resistant 100m"), trend="screenless health wearables"),
    _p(65, sku="SMRT-WEAR-065", name="StrideWatch GPS Sport Watch", brand="StrideWatch", category="smart_wearables", price_cents=34900, stock=27, image_id="photo-1523275335684-37898b6baf30", summary="A GPS sport watch with advanced recovery metrics and on-wrist coaching.", features=("dual-band GPS", "HRV recovery", "AMOLED display", "14-day battery"), trend="proactive fitness coaching wearables"),
    _p(66, sku="SMRT-WEAR-066", name="ZenBand Stress & Sleep Tracker", brand="ZenBand", category="smart_wearables", price_cents=14900, stock=55, image_id="photo-1575311373937-040b8e1fd5b6", summary="A lightweight band that tracks stress, sleep, and guided breathing sessions.", features=("EDA stress sensing", "sleep score", "guided breathing", "5 ATM water resistance"), trend="stress management wearables"),
    _p(67, sku="SMRT-WEAR-067", name="VisionAir AR Smart Glasses", brand="VisionAir", category="smart_wearables", price_cents=49900, stock=15, image_id="photo-1572635196237-14b3f281503f", summary="Lightweight AR glasses that surface notifications, navigation, and hands-free capture.", features=("micro-LED display", "open-ear audio", "12MP camera", "voice controls"), trend="everyday ambient AR eyewear"),
    _p(68, sku="SMRT-WEAR-068", name="TempoBuds Sport ANC Earbuds", brand="TempoBuds", category="smart_wearables", price_cents=17900, stock=61, image_id="photo-1606220588913-b3aacb4d2f46", summary="Sport earbuds with heart-rate sensing and adaptive ANC for training sessions.", features=("in-ear heart-rate sensor", "adaptive ANC", "IP57 rating", "low-latency mode"), trend="biometric audio for fitness"),
    _p(69, sku="SMRT-WEAR-069", name="CardioClip Wearable ECG Monitor", brand="CardioClip", category="smart_wearables", price_cents=12900, stock=38, image_id="photo-1576091160399-112ba8d25d1d", summary="A discreet wearable ECG clip that flags irregular rhythms and shares reports.", features=("single-lead ECG", "arrhythmia alerts", "PDF report export", "7-day battery"), trend="consumer-grade heart health monitoring"),
    _p(70, sku="SMRT-WEAR-070", name="PosturePulse Smart Posture Coach", brand="PosturePulse", category="smart_wearables", price_cents=9900, stock=52, image_id="photo-1598971639058-fab3c3109a00", summary="A small wearable coach that gently cues better posture during desk work.", features=("real-time posture sensing", "gentle vibration cues", "all-day battery", "app coaching plans"), trend="wearable ergonomics coaching"),
    _p(71, sku="SMRT-WELL-071", name="DreamTrack Sleep Sensor Pad", brand="DreamTrack", category="smart_wellness", price_cents=16900, stock=33, image_id="photo-1505693416388-ac5ce068fe85", summary="An under-mattress sleep sensor that tracks breathing, heart rate, and sleep stages without a wearable.", features=("contactless sensing", "sleep stage tracking", "snore detection", "smart alarm"), trend="invisible sleep health monitoring"),
    _p(72, sku="SMRT-WELL-072", name="GlucoLink Smart Glucose Monitor", brand="GlucoLink", category="smart_wellness", price_cents=13900, stock=29, image_id="photo-1579684385127-1ef15d508118", summary="A connected glucose monitor that syncs readings and trends to your phone.", features=("Bluetooth sync", "trend insights", "meal tagging", "shareable reports"), trend="connected chronic-care at home"),
    _p(73, sku="SMRT-WELL-073", name="ThermIQ Smart Forehead Thermometer", brand="ThermIQ", category="smart_wellness", price_cents=6900, stock=74, image_id="photo-1584036561566-baf8f5f1b144", summary="A fast forehead thermometer that logs family temperature history in the app.", features=("1-second readings", "multi-profile history", "fever alerts", "silent mode"), trend="family health tracking devices"),
    _p(74, sku="SMRT-WELL-074", name="MediMind Smart Pill Dispenser", brand="MediMind", category="smart_wellness", price_cents=18900, stock=21, image_id="photo-1585435557343-3b092031a831", summary="A locked smart pill dispenser that reminds and confirms daily medication doses.", features=("locked compartments", "dose reminders", "caregiver alerts", "battery backup"), trend="medication adherence tech for aging in place"),
    _p(75, sku="SMRT-WELL-075", name="BodySync Smart Body Scale", brand="BodySync", category="smart_wellness", price_cents=9900, stock=58, image_id="photo-1576678927484-cc907957088c", summary="A smart scale that measures body composition and syncs trends to your health apps.", features=("body composition metrics", "multi-user recognition", "Wi-Fi sync", "pregnancy mode"), trend="holistic home health metrics"),
    _p(76, sku="SMRT-WELL-076", name="SunriseCue Smart Wake Light", brand="SunriseCue", category="smart_wellness", price_cents=11900, stock=46, image_id="photo-1616486338812-3dadae4b4ace", summary="A sunrise alarm light that wakes you gently with shifting color and sound.", features=("sunrise simulation", "sunset wind-down", "custom alarms", "Matter integration"), trend="circadian wellness routines"),
    _p(77, sku="SMRT-WELL-077", name="SmilePulse Smart Sonic Toothbrush", brand="SmilePulse", category="smart_wellness", price_cents=12900, stock=52, image_id="photo-1559650656-5d1d361ad10e", summary="A sonic toothbrush with pressure sensing and app-guided brushing coverage.", features=("pressure sensor", "zone coaching", "30-day battery", "USB-C travel case"), trend="connected oral health coaching"),
    _p(78, sku="SMRT-WELL-078", name="HydraSip Smart Water Bottle", brand="HydraSip", category="smart_wellness", price_cents=6900, stock=84, image_id="photo-1523362628745-0c100150b504", summary="An insulated smart bottle that tracks hydration and glows when it's time to drink.", features=("hydration tracking", "glow reminders", "temperature retention", "dishwasher-safe lid"), trend="habit-building wellness accessories"),
    _p(79, sku="SMRT-PETS-079", name="PawPort Smart Pet Door", brand="PawPort", category="smart_pets", price_cents=24900, stock=19, image_id="photo-1583337130417-3346a1be7dee", summary="A collar-tag smart pet door that locks automatically for neighborhood animals.", features=("collar-tag access", "curfew schedules", "activity log", "weather sealing"), trend="secure connected pet access"),
    _p(80, sku="SMRT-PETS-080", name="FeastTime Smart Pet Feeder", brand="FeastTime", category="smart_pets", price_cents=16900, stock=36, image_id="photo-1589924691995-400dc9ecc119", summary="A smart feeder that portions meals on schedule and keeps food fresh.", features=("scheduled portions", "jam detection", "voice call to pet", "dual power backup"), trend="automated pet care routines"),
    _p(81, sku="SMRT-PETS-081", name="AquaPaw Smart Pet Fountain", brand="AquaPaw", category="smart_pets", price_cents=8900, stock=48, image_id="photo-1568640347023-a616a30bc3bd", summary="A quiet pet fountain that monitors water level and filter status.", features=("ultra-quiet pump", "filter-life alerts", "water-level sensor", "stainless top"), trend="connected pet hydration"),
    _p(82, sku="SMRT-PETS-082", name="WatchPup Indoor Pet Camera", brand="WatchPup", category="smart_pets", price_cents=14900, stock=31, image_id="photo-1517849845537-4d257902454a", summary="An indoor pet camera with treat toss, two-way audio, and bark alerts.", features=("treat dispenser", "bark/meow alerts", "1080p HDR", "night vision"), trend="interactive remote pet monitoring"),
    _p(83, sku="SMRT-PETS-083", name="LitterLogic Self-Cleaning Litter Box", brand="LitterLogic", category="smart_pets", price_cents=59900, stock=9, image_id="photo-1514888286974-6c03e2ca1dba", summary="A self-cleaning litter box that tracks usage and controls odor automatically.", features=("auto-clean cycle", "odor control", "usage health insights", "safety sensors"), trend="automated pet hygiene"),
    _p(84, sku="SMRT-PETS-084", name="TrackTail GPS Pet Tracker", brand="TrackTail", category="smart_pets", price_cents=7900, stock=57, image_id="photo-1548199973-03cce0bbc87b", summary="A lightweight GPS pet tracker with escape alerts and activity monitoring.", features=("LTE-M tracking", "safe-zone alerts", "activity tracking", "water resistant"), trend="always-on pet safety tracking"),
    _p(85, sku="SMRT-BABY-085", name="LullabyCam Smart Baby Monitor", brand="LullabyCam", category="smart_baby", price_cents=19900, stock=27, image_id="photo-1515488042361-ee00e0ddd4e4", summary="A smart baby monitor with cry detection and sleep insights for caregivers.", features=("2K video", "cry detection", "room temp/humidity", "secure encrypted stream"), trend="AI-assisted infant monitoring"),
    _p(86, sku="SMRT-BABY-086", name="CradleSense Smart Bassinet Sensor", brand="CradleSense", category="smart_baby", price_cents=24900, stock=14, image_id="photo-1522771930-78848d9293e8", summary="A bassinet sensor that tracks breathing motion and sleep patterns with gentle alerts.", features=("breathing motion sensing", "sleep analytics", "soft night light", "pediatrician-shareable reports"), trend="non-contact infant wellness sensing"),
    _p(87, sku="SMRT-BABY-087", name="NurtureGlow Smart Nursery Light", brand="NurtureGlow", category="smart_baby", price_cents=7900, stock=44, image_id="photo-1519710164239-da123dc03ef4", summary="A nursery light with feeding timers and warm scenes that protect nighttime calm.", features=("feeding timer", "warm dim presets", "tap-to-dim", "Matter support"), trend="sleep-friendly nursery automation"),
    _p(88, sku="SMRT-BABY-088", name="TinyTemp Wearable Baby Thermometer", brand="TinyTemp", category="smart_baby", price_cents=9900, stock=39, image_id="photo-1555252333-9f8e92e65df9", summary="A soft wearable thermometer that monitors a baby's temperature continuously.", features=("continuous temp monitoring", "fever alerts", "comfortable patch", "app history"), trend="continuous infant health tracking"),
    _p(89, sku="SMRT-BABY-089", name="SootheSound Smart White Noise Machine", brand="SootheSound", category="smart_baby", price_cents=6900, stock=63, image_id="photo-1519689680058-324335c77eba", summary="A portable white noise machine that adapts sound to soothe naps and bedtime.", features=("adaptive soundscapes", "portable battery", "sleep timer", "nursery-safe volume limit"), trend="smart sleep support for families"),
    _p(90, sku="SMRT-OFF-090", name="FocusTile E-Ink Desk Scheduler", brand="FocusTile", category="smart_office", price_cents=14900, stock=26, image_id="photo-1517694712202-14dd9538aa97", summary="An e-ink desk scheduler that shows your day, focus blocks, and meeting status.", features=("e-ink low-glare display", "calendar sync", "focus timer", "USB-C powered"), trend="calm productivity displays"),
    _p(91, sku="SMRT-OFF-091", name="AirDesk Smart Standing Desk Controller", brand="AirDesk", category="smart_office", price_cents=21900, stock=17, image_id="photo-1518455027359-f3f8164ba6bd", summary="A smart standing-desk controller that reminds you to move and remembers presets.", features=("sit-stand reminders", "4 memory presets", "usage analytics", "anti-collision support"), trend="ergonomic smart workspaces"),
    _p(92, sku="SMRT-OFF-092", name="PresenceLite Smart Desk Occupancy Sensor", brand="PresenceLite", category="smart_office", price_cents=8900, stock=41, image_id="photo-1497366811353-6870744d04b2", summary="A desk presence sensor that automates lighting and status based on occupancy.", features=("mmWave presence detection", "desk status light", "Matter integration", "USB-C powered"), trend="presence-aware office automation"),
    _p(93, sku="SMRT-OFF-093", name="ScanBridge Smart Document Scanner", brand="ScanBridge", category="smart_office", price_cents=29900, stock=13, image_id="photo-1612815154858-60aa4c59eaa6", summary="A compact smart scanner that auto-names, OCRs, and files documents to the cloud.", features=("one-touch scan", "on-device OCR", "auto-crop/deskew", "Wi-Fi 6"), trend="paperless home-office workflows"),
    _p(94, sku="SMRT-OFF-094", name="KeyMind Biometric Desk Lock", brand="KeyMind", category="smart_office", price_cents=12900, stock=34, image_id="photo-1614064641938-3bbee52942c7", summary="A biometric desk drawer lock that secures valuables with fingerprint access.", features=("fingerprint unlock", "tamper alert", "rechargeable battery", "shareable access"), trend="personal security for hybrid work"),
    _p(95, sku="SMRT-OFF-095", name="CableSense Smart Power Organizer", brand="CableSense", category="smart_office", price_cents=7900, stock=59, image_id="photo-1497366754035-f200968a6e72", summary="A desk power organizer that tracks device charging and tames cable clutter.", features=("USB-C PD 100W", "power metering", "cable management tray", "surge protection"), trend="tidy high-power desk setups"),
    _p(96, sku="SMRT-NET-096", name="MeshHalo Wi-Fi 7 Router System 2-Pack", brand="MeshHalo", category="smart_networking", price_cents=44900, stock=20, image_id="photo-1544197150-b99a580bb7a8", summary="A Wi-Fi 7 mesh system that blankets smart homes with fast, low-latency coverage.", features=("Wi-Fi 7 tri-band", "multi-gig WAN", "WPA3 security", "built-in Matter border router"), trend="next-gen connectivity for dense smart homes"),
    _p(97, sku="SMRT-NET-097", name="ThreadBridge Matter Border Router", brand="ThreadBridge", category="smart_networking", price_cents=12900, stock=46, image_id="photo-1558494949-ef010cbdcc31", summary="A dedicated Thread border router that makes Matter devices faster and more reliable.", features=("Thread + Ethernet", "Matter certified", "low-power mesh", "local control priority"), trend="Matter-first interoperable smart homes"),
    _p(98, sku="SMRT-NET-098", name="HomeVault NAS 2-Bay Private Cloud", brand="HomeVault", category="smart_networking", price_cents=39900, stock=12, image_id="photo-1531492746076-161ca9bcad58", summary="A 2-bay NAS for private photo backup and local smart-home video storage.", features=("2-bay RAID", "hardware encryption", "media streaming", "automatic phone backup"), trend="local-first data ownership"),
    _p(99, sku="SMRT-NET-099", name="SignalShield Smart Firewall Appliance", brand="SignalShield", category="smart_networking", price_cents=27900, stock=15, image_id="photo-1563986768609-322da13575f3", summary="A plug-in firewall that protects IoT devices with automatic threat blocking.", features=("IoT device isolation", "automatic threat blocking", "per-device policies", "weekly security reports"), trend="IoT security at the network edge"),
    _p(100, sku="SMRT-NET-100", name="BackyardBeam Outdoor Wi-Fi 7 Extender", brand="BackyardBeam", category="smart_networking", price_cents=24900, stock=22, image_id="photo-1605236453806-6ff36851218e", summary="A weatherproof Wi-Fi 7 extender that brings reliable coverage to yards and garages.", features=("IP65 enclosure", "Wi-Fi 7 backhaul", "PoE powered", "mesh roaming"), trend="seamless indoor-outdoor connectivity"),
)
def _normalize_text(value: str) -> str:
    return " ".join(value.lower().split())


def _normalize_image(value: str) -> str:
    # Unsplash photo identity is the path segment (photo-... / id). Query params may vary.
    base = value.split("?", 1)[0].strip().lower().rstrip("/")
    return base


def _duplicates(values: Iterable[str]) -> list[str]:
    seen: set[str] = set()
    dupes: set[str] = set()
    for value in values:
        if value in seen:
            dupes.add(value)
        seen.add(value)
    return sorted(dupes)


def validate_products(products: tuple[ProductSeed, ...]) -> None:
    errors: list[str] = []

    if len(products) != EXPECTED_PRODUCT_COUNT:
        errors.append(f"expected {EXPECTED_PRODUCT_COUNT} products, got {len(products)}")

    ids = [p.id for p in products]
    skus = [p.sku for p in products]
    names = [p.name for p in products]
    name_keys = [_normalize_text(p.name) for p in products]
    desc_keys = [_normalize_text(p.description) for p in products]
    image_keys = [_normalize_image(p.image_url) for p in products]
    image_ids = [p.image_id for p in products]

    for label, values in (
        ("id", ids),
        ("sku", skus),
        ("name", names),
        ("name(normalized)", name_keys),
        ("description(normalized)", desc_keys),
        ("image_url(normalized)", image_keys),
        ("image_id", image_ids),
    ):
        dupes = _duplicates(values)
        if dupes:
            sample = ", ".join(dupes[:5])
            errors.append(f"duplicate {label} values detected ({len(dupes)}): {sample}")

    allowed_prefix = f"{IMAGE_BASE}photo-"
    for p in products:
        if not p.id.startswith("p_smart_"):
            errors.append(f"{p.id}: id must start with 'p_smart_'")
        if not p.sku or len(p.sku) < 6:
            errors.append(f"{p.id}: invalid sku '{p.sku}'")
        if not p.name or len(p.name) < 8:
            errors.append(f"{p.id}: name too short")
        if len(p.description) < 80:
            errors.append(f"{p.id}: description too short")
        if p.price_cents <= 0:
            errors.append(f"{p.id}: price_cents must be positive")
        if p.stock < 0:
            errors.append(f"{p.id}: stock must be non-negative")
        if not p.category or " " in p.category:
            errors.append(f"{p.id}: category must be a non-empty slug")
        if not p.brand.strip():
            errors.append(f"{p.id}: brand is required")
        if not p.image_url.startswith(allowed_prefix):
            errors.append(f"{p.id}: image_url must be an Unsplash photo URL")
        if "?" not in p.image_url or "auto=format" not in p.image_url:
            errors.append(f"{p.id}: image_url must include Unsplash sizing params")
        if len(p.features) < 3:
            errors.append(f"{p.id}: at least 3 features required")
        if not p.trend.strip():
            errors.append(f"{p.id}: trend is required")

    if errors:
        raise ValueError("Seed catalog validation failed:\n- " + "\n- ".join(errors))


def _ensure_seller(session: Session) -> None:
    existing = session.exec(select(Seller).where(Seller.user_id == SELLER_ID)).first()
    if existing:
        if existing.display_name != SELLER_NAME:
            existing.display_name = SELLER_NAME
            session.add(existing)
        return
    session.add(
        Seller(
            id=SELLER_ID,
            user_id=SELLER_ID,
            display_name=SELLER_NAME,
            onboarding_status="complete",
            charges_enabled=False,
            payouts_enabled=False,
        )
    )


def _conflicting_existing_product(session: Session, seed: ProductSeed) -> str | None:
    existing = session.get(Product, seed.id)
    if existing:
        if existing.image_url != seed.image_url or existing.name != seed.name or existing.category != seed.category:
            return f"existing product {seed.id} conflicts with seed definition (name/image/category mismatch)"
        return None

    name_conflict = session.exec(select(Product).where(Product.name == seed.name)).first()
    if name_conflict:
        return f"name '{seed.name}' already used by {name_conflict.id}"

    image_conflict = session.exec(select(Product).where(Product.image_url == seed.image_url)).first()
    if image_conflict:
        return f"image URL for {seed.id} already used by {image_conflict.id}"

    return None


def _database_target() -> str:
    url = os.environ.get("DATABASE_URL", "")
    if not url:
        return "(DATABASE_URL not set; using app.db default)"
    # Redact credentials for safe logging.
    if url.startswith("sqlite"):
        return url
    try:
        from urllib.parse import urlsplit

        parts = urlsplit(url)
        host = parts.hostname or ""
        name = (parts.path or "").lstrip("/")
        return f"{parts.scheme}://{host}/{name}"
    except Exception:
        return "(configured)"


def seed_products(products: tuple[ProductSeed, ...] = PRODUCTS) -> dict[str, int | bool]:
    validate_products(products)
    init_db()
    print(f"Database target: {_database_target()}")

    with Session(engine) as session:
        _ensure_seller(session)

        conflicts = []
        to_create: list[ProductSeed] = []
        for seed in products:
            conflict = _conflicting_existing_product(session, seed)
            if conflict:
                conflicts.append(conflict)
                continue
            if not session.get(Product, seed.id):
                to_create.append(seed)

        if conflicts:
            raise RuntimeError(
                "Refusing to seed due to conflicting existing records:\n- "
                + "\n- ".join(conflicts[:10])
            )

        for seed in to_create:
            session.add(seed.as_product())

        session.commit()

        total = len(session.exec(select(Product)).all())
        seeded_present = sum(1 for p in products if session.get(Product, p.id) is not None)

        print(f"Catalog version: {CATALOG_VERSION}")
        print(f"Validated seed products: {len(products)}")
        print(f"Inserted new products: {len(to_create)}")
        print(f"Seed products present: {seeded_present}/{len(products)}")
        print(f"Total products in database: {total}")

        return {
            "validated": len(products),
            "inserted": len(to_create),
            "seed_present": seeded_present,
            "total": total,
            "ok": seeded_present == len(products),
        }


def run() -> None:
    result = seed_products(PRODUCTS)
    if not result["ok"]:
        raise SystemExit(1)


if __name__ == "__main__":
    run()


