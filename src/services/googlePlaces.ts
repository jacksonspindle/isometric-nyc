// Google Places API Service

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export interface PlaceSearchResult {
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  types: string[];
  rating?: number;
  userRatingsTotal?: number;
  priceLevel?: number;
  openNow?: boolean;
}

export interface PlaceDetails {
  placeId: string;
  name: string;
  address: string;
  formattedPhone?: string;
  website?: string;
  rating?: number;
  userRatingsTotal?: number;
  priceLevel?: number;
  types: string[];
  openingHours?: {
    openNow: boolean;
    weekdayText: string[];
  };
  reviews?: {
    authorName: string;
    rating: number;
    text: string;
    relativeTime: string;
  }[];
  photos?: string[];
  lat: number;
  lng: number;
  vicinity?: string;
  businessStatus?: string;
  editorialSummary?: string;
}

// Search for places using text query
export async function searchPlaces(query: string): Promise<PlaceSearchResult[]> {
  const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query + ' New York City')}&key=${API_KEY}`;

  // Use our proxy to avoid CORS
  const proxyUrl = `/api/places/textsearch?query=${encodeURIComponent(query + ' New York City')}`;

  try {
    const response = await fetch(proxyUrl);
    const data = await response.json();

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      console.error('Places API error:', data.status);
      return [];
    }

    return (data.results || []).map((place: any) => ({
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address,
      lat: place.geometry.location.lat,
      lng: place.geometry.location.lng,
      types: place.types || [],
      rating: place.rating,
      userRatingsTotal: place.user_ratings_total,
      priceLevel: place.price_level,
      openNow: place.opening_hours?.open_now,
    }));
  } catch (error) {
    console.error('Error searching places:', error);
    return [];
  }
}

// Get place details by place ID
export async function getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
  const fields = [
    'place_id', 'name', 'formatted_address', 'formatted_phone_number',
    'website', 'rating', 'user_ratings_total', 'price_level', 'types',
    'opening_hours', 'reviews', 'photos', 'geometry', 'vicinity',
    'business_status', 'editorial_summary'
  ].join(',');

  const proxyUrl = `/api/places/details?place_id=${placeId}&fields=${fields}`;

  try {
    const response = await fetch(proxyUrl);
    const data = await response.json();

    if (data.status !== 'OK') {
      console.error('Place details error:', data.status);
      return null;
    }

    const place = data.result;

    return {
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address,
      formattedPhone: place.formatted_phone_number,
      website: place.website,
      rating: place.rating,
      userRatingsTotal: place.user_ratings_total,
      priceLevel: place.price_level,
      types: place.types || [],
      openingHours: place.opening_hours ? {
        openNow: place.opening_hours.open_now,
        weekdayText: place.opening_hours.weekday_text || [],
      } : undefined,
      reviews: place.reviews?.map((review: any) => ({
        authorName: review.author_name,
        rating: review.rating,
        text: review.text,
        relativeTime: review.relative_time_description,
      })),
      photos: place.photos?.map((photo: any) =>
        `/api/places/photo?photo_reference=${photo.photo_reference}&maxwidth=400`
      ),
      lat: place.geometry.location.lat,
      lng: place.geometry.location.lng,
      vicinity: place.vicinity,
      businessStatus: place.business_status,
      editorialSummary: place.editorial_summary?.overview,
    };
  } catch (error) {
    console.error('Error getting place details:', error);
    return null;
  }
}

// Find nearby places by location
export async function getNearbyPlaces(lat: number, lng: number, radius: number = 50): Promise<PlaceSearchResult[]> {
  const proxyUrl = `/api/places/nearby?location=${lat},${lng}&radius=${radius}`;

  try {
    const response = await fetch(proxyUrl);
    const data = await response.json();

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      console.error('Nearby search error:', data.status);
      return [];
    }

    return (data.results || []).map((place: any) => ({
      placeId: place.place_id,
      name: place.name,
      address: place.vicinity || place.formatted_address,
      lat: place.geometry.location.lat,
      lng: place.geometry.location.lng,
      types: place.types || [],
      rating: place.rating,
      userRatingsTotal: place.user_ratings_total,
      priceLevel: place.price_level,
      openNow: place.opening_hours?.open_now,
    }));
  } catch (error) {
    console.error('Error getting nearby places:', error);
    return [];
  }
}

// Get a nice display type from Google's type array
export function getDisplayType(types: string[]): string {
  const typeMap: Record<string, string> = {
    restaurant: 'Restaurant',
    cafe: 'Cafe',
    bar: 'Bar',
    night_club: 'Night Club',
    bakery: 'Bakery',
    meal_takeaway: 'Takeout',
    meal_delivery: 'Delivery',
    store: 'Store',
    clothing_store: 'Clothing Store',
    shoe_store: 'Shoe Store',
    jewelry_store: 'Jewelry Store',
    electronics_store: 'Electronics Store',
    furniture_store: 'Furniture Store',
    home_goods_store: 'Home Goods',
    book_store: 'Bookstore',
    grocery_or_supermarket: 'Grocery Store',
    supermarket: 'Supermarket',
    convenience_store: 'Convenience Store',
    department_store: 'Department Store',
    shopping_mall: 'Shopping Mall',
    gym: 'Gym',
    spa: 'Spa',
    hair_care: 'Hair Salon',
    beauty_salon: 'Beauty Salon',
    museum: 'Museum',
    art_gallery: 'Art Gallery',
    movie_theater: 'Movie Theater',
    tourist_attraction: 'Attraction',
    point_of_interest: 'Point of Interest',
    park: 'Park',
    church: 'Church',
    synagogue: 'Synagogue',
    mosque: 'Mosque',
    hindu_temple: 'Hindu Temple',
    hospital: 'Hospital',
    pharmacy: 'Pharmacy',
    doctor: 'Doctor',
    dentist: 'Dentist',
    bank: 'Bank',
    atm: 'ATM',
    lodging: 'Hotel',
    real_estate_agency: 'Real Estate',
    school: 'School',
    university: 'University',
    library: 'Library',
    subway_station: 'Subway Station',
    train_station: 'Train Station',
    bus_station: 'Bus Station',
    parking: 'Parking',
    gas_station: 'Gas Station',
    car_dealer: 'Car Dealer',
    car_repair: 'Auto Repair',
  };

  for (const type of types) {
    if (typeMap[type]) {
      return typeMap[type];
    }
  }

  // Fallback: format the first meaningful type
  const meaningfulTypes = types.filter(t =>
    !['point_of_interest', 'establishment', 'premise', 'street_address'].includes(t)
  );

  if (meaningfulTypes.length > 0) {
    return meaningfulTypes[0].replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  return 'Place';
}

// Format price level
export function formatPriceLevel(level?: number): string {
  if (level === undefined) return '';
  return '$'.repeat(level) || 'Free';
}

// Format rating as stars
export function formatRating(rating?: number): string {
  if (!rating) return '';
  return '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
}
