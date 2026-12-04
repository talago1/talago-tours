export type TripCartCheckoutStatus =
  | 'IDLE'
  | 'CONFIRMED'
  | 'ONLINE_PAYMENT_STARTED'
  | 'ERROR';

export interface TripCartItem {
  cartItemId: string;
  tourId: string;
  slug: string;
  title: string;
  coverImage: string;
  vertical: 'EXPERIENCE' | 'STAY' | 'TRANSFER' | 'SERVICE';
  departureDate: string;
  checkOutDate?: string;
  nightsCount?: number;
  selectedTime?: string;
  roundTrip?: boolean;
  returnDate?: string;
  serviceUnits?: number;
  adultsCount: number;
  childrenCount: number;
  infantsCount: number;
  selectedAddonIds: string[];
  estimatedTotalUSD: number;
  allowPayAtLocation: boolean;
  allowFullOnline: boolean;
  allowDeposit: boolean;
  depositPercentage: number;
  hotelPickupIncluded: boolean;
  pickupType?: string;
  checkoutStatus?: TripCartCheckoutStatus;
  bookingReference?: string;
  accessToken?: string;
  confirmationUrl?: string;
  errorMessage?: string;
  addedAt: number;
}

export interface PendingOnlineCartItem {
  cartItemId: string;
  accessToken: string;
  bookingReference: string;
}

export interface TripCartContextValue {
  items: TripCartItem[];
  count: number;
  isLoaded: boolean;
  drawerOpen: boolean;
  pendingOnlinePayment: PendingOnlineCartItem | null;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (item: Omit<TripCartItem, 'cartItemId' | 'addedAt' | 'checkoutStatus'>) => TripCartItem;
  removeFromCart: (cartItemId: string) => void;
  updateItemState: (
    cartItemId: string,
    patch: Partial<Pick<TripCartItem, 'checkoutStatus' | 'bookingReference' | 'accessToken' | 'confirmationUrl' | 'errorMessage'>>,
  ) => void;
  setPendingOnlinePayment: (pending: PendingOnlineCartItem | null) => void;
  clearCart: () => void;
}
