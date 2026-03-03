import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Truck, CreditCard, Banknote, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useCart, useAuth } from '@/context/AppContext';
// @ts-ignore
import api from '../api/axios'; 

// Helper to format price
const formatPrice = (price: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
};

const Checkout = () => {
  const navigate = useNavigate();
  // @ts-ignore
  const { items, subtotal, gst, total, clearCart } = useCart();
  // @ts-ignore
  const { user } = useAuth();
  
  // Initialize state
  const initialAddress = (user && user.addresses && user.addresses.length > 0) ? user.addresses[0].id : 'new';
  const [selectedAddressId, setSelectedAddressId] = useState<string>(initialAddress);
  
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('online');
  const [isLoading, setIsLoading] = useState(false);
  
  const [showNewAddress, setShowNewAddress] = useState(initialAddress === 'new');

  // New Address Form State
  const [newAddress, setNewAddress] = useState({
    name: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
  });

  // Redirect if cart is empty
  if (!items || items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <h2 className="text-xl font-bold">Your cart is empty</h2>
        <Button className="mt-4" onClick={() => navigate('/products')}>Go Shopping</Button>
      </div>
    );
  }

  const handleProceedToPayment = async () => {
    setIsLoading(true);
    try {
      // 1. Prepare Shipping Address (FIXED FOR ADMIN DASHBOARD)
      let shippingAddress;

      if (showNewAddress || selectedAddressId === 'new') {
        // Validation
        if (!newAddress.line1 || !newAddress.city || !newAddress.phone || !newAddress.pincode) {
          alert("Please fill in address line 1, city, pincode, and phone number.");
          setIsLoading(false);
          return;
        }
        
        // Backend Format: Separate fields ensure Admin Panel works correctly
        shippingAddress = {
          address: `${newAddress.line1}, ${newAddress.line2 || ''}`, // Changed 'street' to 'address'
          city: newAddress.city,
          postalCode: newAddress.pincode, // Sent separately
          country: 'India',
          phone: newAddress.phone
        };
      } else {
        // Use Saved Address
        const savedAddr = user?.addresses?.find((a: any) => a.id === selectedAddressId);
        if (!savedAddr) {
          alert("Please select a valid address.");
          setIsLoading(false);
          return;
        }
        
        // Map Saved Address to Backend Format
        shippingAddress = {
          address: `${savedAddr.line1}, ${savedAddr.line2 || ''}`,
          city: savedAddr.city,
          postalCode: savedAddr.pincode,
          country: 'India',
          phone: savedAddr.phone || user.phone || "9999999999"
        };
      }

      // 2. Prepare Order Data
      const orderPayload = {
        orderItems: items.map((item: any) => ({
          product: item.product.id || item.product._id, // Ensure MongoDB ID is sent
          name: item.product.name,
          quantity: item.quantity, 
          price: item.product.price // Price at time of purchase
        })),
        shippingAddress: shippingAddress, // Now has correct structure
        paymentMethod: paymentMethod, 
        totalAmount: total 
      };

      console.log("Sending Order Payload:", orderPayload); 

      // 3. API Call
      const { data } = await api.post('/orders', orderPayload);

      // 4. Success
      alert(`Order Placed Successfully! Order ID: ${data._id}`);
      
      if(clearCart) clearCart(); 
      
      // Navigate to Orders page to see status
      navigate('/dashboard/orders'); 

    } catch (error: any) {
      console.error("Order Failed:", error);
      const errMsg = error.response?.data?.message || error.message || "Failed to place order";
      alert(`Error: ${errMsg}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-2xl md:text-3xl font-bold mb-8">Checkout</h1>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left Side: Address & Payment */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Address Section */}
              <Card className="border-border/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary" />
                    Delivery Address
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {user && user.addresses && user.addresses.length > 0 && (
                    <RadioGroup 
                      value={showNewAddress ? "new" : selectedAddressId} 
                      onValueChange={(val) => {
                        if (val === "new") {
                          setShowNewAddress(true);
                          setSelectedAddressId("new");
                        } else {
                          setShowNewAddress(false);
                          setSelectedAddressId(val);
                        }
                      }}
                    >
                      {user.addresses.map((address: any) => (
                        <div key={address.id} className={`flex items-start space-x-3 p-4 rounded-lg border ${selectedAddressId === address.id && !showNewAddress ? 'border-primary bg-primary/5' : 'border-border'}`}>
                          <RadioGroupItem value={address.id} id={address.id} className="mt-1" />
                          <label htmlFor={address.id} className="flex-1 cursor-pointer">
                            <span className="font-semibold">{address.name}</span>
                            <p className="text-sm text-muted-foreground">{address.line1}, {address.city}</p>
                          </label>
                        </div>
                      ))}
                      
                      <div className="flex items-center space-x-2 mt-4">
                        <RadioGroupItem value="new" id="new-addr" />
                        <Label htmlFor="new-addr">Add a new address</Label>
                      </div>
                    </RadioGroup>
                  )}

                  {/* New Address Form */}
                  {(showNewAddress || !user?.addresses?.length) && (
                    <div className="space-y-4 p-4 border rounded-lg bg-muted/30 mt-4">
                      <h4 className="font-semibold">Enter Details</h4>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Full Name</Label>
                          <Input value={newAddress.name} onChange={e => setNewAddress({...newAddress, name: e.target.value})} placeholder="Alankrit Asthana" />
                        </div>
                        <div className="space-y-2">
                          <Label>Phone (Required)</Label>
                          <Input value={newAddress.phone} onChange={e => setNewAddress({...newAddress, phone: e.target.value})} placeholder="9876543210" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Address Line 1</Label>
                        <Input value={newAddress.line1} onChange={e => setNewAddress({...newAddress, line1: e.target.value})} placeholder="Hostel/Flat No." />
                      </div>
                      <div className="space-y-2">
                        <Label>Address Line 2</Label>
                        <Input value={newAddress.line2} onChange={e => setNewAddress({...newAddress, line2: e.target.value})} placeholder="Area/Colony" />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="space-y-2">
                          <Label>City</Label>
                          <Input value={newAddress.city} onChange={e => setNewAddress({...newAddress, city: e.target.value})} placeholder="Kanpur" />
                        </div>
                        <div className="space-y-2">
                          <Label>State</Label>
                          <Input value={newAddress.state} onChange={e => setNewAddress({...newAddress, state: e.target.value})} placeholder="UP" />
                        </div>
                        <div className="space-y-2">
                          <Label>Pincode</Label>
                          <Input value={newAddress.pincode} onChange={e => setNewAddress({...newAddress, pincode: e.target.value})} placeholder="208001" />
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Payment Method */}
              <Card className="border-border/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-primary" />
                    Payment Method
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as any)}>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border ${paymentMethod === 'online' ? 'border-primary bg-primary/5' : 'border-border'}`}>
                      <RadioGroupItem value="online" id="online" />
                      <Label htmlFor="online" className="cursor-pointer flex-1">Online Payment (UPI/Card)</Label>
                    </div>
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border ${paymentMethod === 'cod' ? 'border-primary bg-primary/5' : 'border-border'}`}>
                      <RadioGroupItem value="cod" id="cod" />
                      <Label htmlFor="cod" className="cursor-pointer flex-1">Cash on Delivery</Label>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>
            </div>

            {/* Right Side: Order Summary */}
            <div>
              <Card className="border-border/50 sticky top-24">
                <CardHeader><CardTitle>Order Summary</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {items.map((item: any) => (
                      <div key={item.product.id} className="flex gap-3">
                        <img src={item.product.image || (item.product.images ? item.product.images[0] : '')} className="h-12 w-12 rounded-md object-cover bg-muted" alt="" />
                        <div className="flex-1">
                          <p className="text-sm font-medium line-clamp-1">{item.product.name}</p>
                          <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                        </div>
                        <p className="text-sm font-medium">{formatPrice(item.product.price * item.quantity)}</p>
                      </div>
                    ))}
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
                    <div className="flex justify-between text-sm"><span>GST (18%)</span><span>{formatPrice(gst)}</span></div>
                    <div className="flex justify-between text-sm"><span>Total</span><span className="font-bold">{formatPrice(total)}</span></div>
                  </div>
                  <Button onClick={handleProceedToPayment} className="w-full" disabled={isLoading}>
                    {isLoading ? 'Processing...' : 'Place Order'}
                  </Button>
                </CardContent>
              </Card>
            </div>

          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Checkout;