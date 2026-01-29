import type { GeoCoordinates } from './coordinates';

export interface BuildingInfo {
  name: string | null;
  address: string;
  neighborhood: string | null;
  borough: string | null;
  city: string | null;
  postcode: string | null;
  type: string | null;
  source: 'osm' | 'pluto';
  // PLUTO-specific fields (may be null for OSM data)
  numFloors: number | null;
  yearBuilt: number | null;
  numUnits: number | null;
  buildingArea: number | null;
  landUse: string | null;
  buildingClass: string | null;
  zoneDist: string | null;
  ownerName: string | null;
  bbl: string | null;
}

// OpenStreetMap Nominatim API for reverse geocoding
const NOMINATIM_API = 'https://nominatim.openstreetmap.org/reverse';

// NYC PLUTO API for detailed building data
const PLUTO_API = 'https://data.cityofnewyork.us/resource/64uk-42ks.json';

/**
 * Get building information at a location
 * Uses OpenStreetMap Nominatim for name/address, then enriches with PLUTO data if available
 */
export async function getBuildingAtLocation(coords: GeoCoordinates): Promise<BuildingInfo | null> {
  // First, get OSM data (better for landmarks and building names)
  const osmData = await getOSMData(coords);

  // Then try to get PLUTO data for additional details
  const plutoData = await getPLUTOData(coords);

  if (osmData) {
    // Merge PLUTO data into OSM result if available
    if (plutoData) {
      return {
        ...osmData,
        numFloors: plutoData.numFloors,
        yearBuilt: plutoData.yearBuilt,
        numUnits: plutoData.numUnits,
        buildingArea: plutoData.buildingArea,
        landUse: plutoData.landUse,
        buildingClass: plutoData.buildingClass,
        zoneDist: plutoData.zoneDist,
        ownerName: plutoData.ownerName,
        bbl: plutoData.bbl,
      };
    }
    return osmData;
  }

  // Fall back to PLUTO only if OSM has no data
  return plutoData;
}

async function getOSMData(coords: GeoCoordinates): Promise<BuildingInfo | null> {
  try {
    const params = new URLSearchParams({
      lat: coords.lat.toString(),
      lon: coords.lng.toString(),
      format: 'json',
      addressdetails: '1',
      zoom: '18', // Building level detail
    });

    const response = await fetch(`${NOMINATIM_API}?${params}`, {
      headers: {
        'User-Agent': 'IsometricNYCExplorer/1.0',
      },
    });

    if (!response.ok) {
      console.error('Nominatim API error:', response.status);
      return null;
    }

    const data = await response.json();

    if (!data || data.error) {
      return null;
    }

    const address = data.address || {};

    return {
      name: data.name || address.building || null,
      address: formatOSMAddress(data),
      neighborhood: address.neighbourhood || address.quarter || null,
      borough: address.suburb || address.borough || null,
      city: address.city || address.town || 'New York',
      postcode: address.postcode || null,
      type: formatBuildingType(data.type, data.class),
      source: 'osm',
      // These will be filled in by PLUTO if available
      numFloors: null,
      yearBuilt: null,
      numUnits: null,
      buildingArea: null,
      landUse: null,
      buildingClass: null,
      zoneDist: null,
      ownerName: null,
      bbl: null,
    };
  } catch (error) {
    console.error('Error fetching OSM data:', error);
    return null;
  }
}

async function getPLUTOData(coords: GeoCoordinates): Promise<BuildingInfo | null> {
  try {
    const radius = 0.0003; // ~30m
    const minLat = coords.lat - radius;
    const maxLat = coords.lat + radius;
    const minLng = coords.lng - radius;
    const maxLng = coords.lng + radius;

    const whereClause = `latitude >= '${minLat}' AND latitude <= '${maxLat}' AND longitude >= '${minLng}' AND longitude <= '${maxLng}'`;

    const query = new URLSearchParams({
      $where: whereClause,
      $limit: '10',
    });

    const response = await fetch(`${PLUTO_API}?${query}`);

    if (!response.ok) {
      return null;
    }

    const data = await response.json();

    if (data.length === 0) {
      return null;
    }

    // Find closest building
    const closest = findClosestBuilding(data, coords);
    return mapPlutoResponse(closest);
  } catch (error) {
    console.error('Error fetching PLUTO data:', error);
    return null;
  }
}

function findClosestBuilding(buildings: Record<string, unknown>[], target: GeoCoordinates): Record<string, unknown> {
  let closest = buildings[0];
  let minDist = Infinity;

  for (const building of buildings) {
    const lat = parseFloat(building.latitude as string);
    const lng = parseFloat(building.longitude as string);

    if (isNaN(lat) || isNaN(lng)) continue;

    const dist = Math.pow(lat - target.lat, 2) + Math.pow(lng - target.lng, 2);
    if (dist < minDist) {
      minDist = dist;
      closest = building;
    }
  }

  return closest;
}

function formatOSMAddress(data: Record<string, unknown>): string {
  const address = data.address as Record<string, string> || {};

  // Try to build a nice address
  const parts: string[] = [];

  if (address.house_number && address.road) {
    parts.push(`${address.house_number} ${address.road}`);
  } else if (address.road) {
    parts.push(address.road);
  }

  if (parts.length === 0 && data.display_name) {
    // Use first part of display name
    const displayParts = (data.display_name as string).split(',');
    return displayParts.slice(0, 2).join(',').trim();
  }

  return parts.join(', ') || 'Unknown Address';
}

function formatBuildingType(type: string | null, osmClass: string | null): string | null {
  if (!type) return null;

  const typeMap: Record<string, string> = {
    'commercial': 'Commercial Building',
    'residential': 'Residential Building',
    'office': 'Office Building',
    'retail': 'Retail',
    'apartments': 'Apartment Building',
    'house': 'House',
    'hotel': 'Hotel',
    'church': 'Church',
    'school': 'School',
    'hospital': 'Hospital',
    'university': 'University',
    'public': 'Public Building',
    'government': 'Government Building',
    'industrial': 'Industrial',
    'warehouse': 'Warehouse',
    'yes': osmClass === 'building' ? 'Building' : null,
  };

  return typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1);
}

function mapPlutoResponse(record: Record<string, unknown>): BuildingInfo {
  return {
    name: null,
    address: String(record.address || 'Unknown'),
    neighborhood: null,
    borough: formatBorough(record.borough as string),
    city: 'New York',
    postcode: String(record.zipcode || ''),
    type: null,
    source: 'pluto',
    numFloors: parseNumber(record.numfloors),
    yearBuilt: parseNumber(record.yearbuilt),
    numUnits: parseNumber(record.unitstotal),
    buildingArea: parseNumber(record.bldgarea),
    landUse: formatLandUse(record.landuse as string),
    buildingClass: String(record.bldgclass || ''),
    zoneDist: String(record.zonedist1 || ''),
    ownerName: String(record.ownername || ''),
    bbl: String(record.bbl || ''),
  };
}

function formatBorough(code: string): string {
  const boroughMap: Record<string, string> = {
    'MN': 'Manhattan',
    'BX': 'Bronx',
    'BK': 'Brooklyn',
    'QN': 'Queens',
    'SI': 'Staten Island',
    '1': 'Manhattan',
    '2': 'Bronx',
    '3': 'Brooklyn',
    '4': 'Queens',
    '5': 'Staten Island',
  };
  return boroughMap[code] || code || '';
}

function parseNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return isNaN(num) ? null : num;
}

function formatLandUse(code: string): string {
  const landUseMap: Record<string, string> = {
    '01': 'One & Two Family',
    '02': 'Multi-Family Walk-Up',
    '03': 'Multi-Family Elevator',
    '04': 'Mixed Residential & Commercial',
    '05': 'Commercial & Office',
    '06': 'Industrial & Manufacturing',
    '07': 'Transportation & Utility',
    '08': 'Public Facilities',
    '09': 'Open Space',
    '10': 'Parking',
    '11': 'Vacant Land',
    '1': 'One & Two Family',
    '2': 'Multi-Family Walk-Up',
    '3': 'Multi-Family Elevator',
    '4': 'Mixed Residential & Commercial',
    '5': 'Commercial & Office',
    '6': 'Industrial & Manufacturing',
    '7': 'Transportation & Utility',
    '8': 'Public Facilities',
    '9': 'Open Space',
  };
  return landUseMap[code] || code || '';
}

/**
 * Get building class description
 */
export function getBuildingClassDescription(code: string): string {
  const firstChar = code?.charAt(0)?.toUpperCase();
  const classMap: Record<string, string> = {
    'A': 'One Family Dwelling',
    'B': 'Two Family Dwelling',
    'C': 'Walk-Up Apartment',
    'D': 'Elevator Apartment',
    'E': 'Warehouse',
    'F': 'Factory/Industrial',
    'G': 'Garage',
    'H': 'Hotel',
    'I': 'Hospital/Health',
    'J': 'Theatre',
    'K': 'Store Building',
    'L': 'Loft Building',
    'M': 'Church/Religious',
    'N': 'Asylum/Home',
    'O': 'Office Building',
    'P': 'Indoor Recreation',
    'Q': 'Outdoor Recreation',
    'R': 'Condo',
    'S': 'Mixed Use',
    'T': 'Transportation',
    'U': 'Utility',
    'V': 'Vacant Land',
    'W': 'Educational',
    'Y': 'Government',
    'Z': 'Misc',
  };
  return classMap[firstChar] || '';
}
