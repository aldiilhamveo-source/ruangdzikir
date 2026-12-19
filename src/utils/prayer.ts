import { Coordinates, CalculationMethod, PrayerTimes } from 'adhan';

export interface LocationCoords {
  lat: number;
  lng: number;
  city?: string;
  updatedAt: number;
}

// Typical standard fallback prayer times for ID context (WIB / Western Indonesia Time zone)
// If location is not provided, we can estimate times based on 11:45-12:00 Dzuhur, etc.
export interface PrayerTimesDict {
  subuh: Date;
  dzuhur: Date;
  ashar: Date;
  maghrib: Date;
  isya: Date;
}

export function getFallbackPrayerTimes(date: Date = new Date()): PrayerTimesDict {
  const d = new Date(date);
  
  const subuh = new Date(d);
  subuh.setHours(4, 30, 0, 0);

  const dzuhur = new Date(d);
  dzuhur.setHours(11, 45, 0, 0);

  const ashar = new Date(d);
  ashar.setHours(15, 0, 0, 0);

  const maghrib = new Date(d);
  maghrib.setHours(17, 55, 0, 0);

  const isya = new Date(d);
  isya.setHours(19, 5, 0, 0);

  return { subuh, dzuhur, ashar, maghrib, isya };
}

export function calculatePrayerTimes(lat: number, lng: number, date: Date = new Date()): PrayerTimesDict {
  try {
    const coordinates = new Coordinates(lat, lng);
    // Custom settings for KEMENAG / Singapore method which is accurate for Indonesia
    // Fajr angle of 20 degrees, Isha angle of 18 degrees is the Indonesian standard
    const params = CalculationMethod.Singapore();
    params.fajrAngle = 20.0;
    params.ishaAngle = 18.0;

    const prayerTimes = new PrayerTimes(coordinates, date, params);

    return {
      subuh: prayerTimes.fajr,
      dzuhur: prayerTimes.dhuhr,
      ashar: prayerTimes.asr,
      maghrib: prayerTimes.maghrib,
      isya: prayerTimes.isha
    };
  } catch (error) {
    console.error("Failed to calculate prayer times with adhan:", error);
    return getFallbackPrayerTimes(date);
  }
}

export async function fetchCityName(lat: number, lng: number): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=12&addressdetails=1`;
    // We add a friendly referrer/user-agent or standard fetch
    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'id,en',
        'User-Agent': 'RuangDzikir/1.0'
      }
    });
    if (!response.ok) {
      throw new Error("HTTP error " + response.status);
    }
    const data = await response.json();
    if (data && data.address) {
      const city = data.address.city || data.address.town || data.address.village || data.address.suburb || data.address.municipality || data.address.county || data.address.city_district;
      const state = data.address.state || data.address.region;
      if (city && state) {
        // Clean up text like "Kecamatan Kendal" or "Kabupaten Kendal" for clean aesthetic
        const cleanCity = city.replace(/Kecamatan\s+|Kabupaten\s+|Kota\s+/gi, '').trim();
        const cleanState = state.replace(/Provinsi\s+/gi, '').trim();
        return `${cleanCity}, ${cleanState}`;
      } else if (city) {
        return city.replace(/Kecamatan\s+|Kabupaten\s+|Kota\s+/gi, '').trim();
      } else if (state) {
        return state.replace(/Provinsi\s+/gi, '').trim();
      }
    }
    return "Lokasi aktif";
  } catch (error) {
    console.warn("nominatim geo lookup failed:", error);
    return "Lokasi aktif";
  }
}

export interface NextPrayerInfo {
  name: string;
  time: Date;
  countdownSeconds: number;
}

export function getNextPrayer(prayerTimes: PrayerTimesDict, now: Date = new Date(), lat?: number, lng?: number): NextPrayerInfo {
  const currentMs = now.getTime();
  
  const pList = [
    { name: 'Subuh', time: prayerTimes.subuh },
    { name: 'Dzuhur', time: prayerTimes.dzuhur },
    { name: 'Ashar', time: prayerTimes.ashar },
    { name: 'Maghrib', time: prayerTimes.maghrib },
    { name: 'Isya', time: prayerTimes.isya }
  ];

  // Find the first prayer today that is in the future
  for (const p of pList) {
    if (p.time.getTime() > currentMs) {
      return {
        name: p.name,
        time: p.time,
        countdownSeconds: Math.floor((p.time.getTime() - currentMs) / 1000)
      };
    }
  }

  // If all prayers today completed, next is Subuh of tomorrow
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowPrayers = (lat !== undefined && lng !== undefined)
    ? calculatePrayerTimes(lat, lng, tomorrow)
    : getFallbackPrayerTimes(tomorrow);

  // In case fallback is used:
  const tomorrowSubuh = new Date(tomorrowPrayers.subuh);
  
  return {
    name: 'Subuh',
    time: tomorrowSubuh,
    countdownSeconds: Math.floor((tomorrowSubuh.getTime() - currentMs) / 1000)
  };
}
