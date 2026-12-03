import {
  EmbeddedCheckout,
  EmbeddedCheckoutProvider
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect } from "react";
import { useLocation, useNavigate } from 'react-router';
import '../css/Checkout.css';

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
// This is your test publishable API key.

const publishableKey =
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
const stripePromise = loadStripe(publishableKey);

const CheckoutForm = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Extract the background state payload
  const clientSecret = location.state?.clientSecret;

  useEffect(() => {
    // UX Safeguard: If someone tries to visit /checkout directly with no active session, send them back
    if (!clientSecret) {
      navigate("/cart");
    }
  }, [clientSecret, navigate]);

  if (!clientSecret) return null;

  const options = { clientSecret };

  return (
    <div id="checkout">
      <EmbeddedCheckoutProvider
        stripe={stripePromise}
        options={options}
      >
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  )
}

export default CheckoutForm
