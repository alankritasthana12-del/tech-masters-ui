import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print'; // ✅ Import for printing
import { ArrowLeft, MapPin, CreditCard, Package, Loader2, AlertCircle, Printer, Mail, Phone } from 'lucide-react'; // ✅ Added Printer, Mail, Phone icons
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { DeliveryTimer } from '@/components/common/DeliveryTimer';
// @ts-ignore
import api from '@/api/axios'; 

// Helper to format price
const formatPrice = (price: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
};

// Status Configuration matching your Backend Enums
const statusConfig: Record<string, { label: string; color: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }> = {
  'Pending': { label: 'Pending', color: 'text-muted-foreground', variant: 'outline' },
  'Processing': { label: 'Processing', color: 'text-primary', variant: 'secondary' },
  'Shipped': { label: 'Shipped', color: 'text-blue-600', variant: 'default' },
  'Delivered': { label: 'Delivered', color: 'text-green-600', variant: 'secondary' },
  'Cancelled': { label: 'Cancelled', color: 'text-red-600', variant: 'destructive' },
};

const OrderDetail = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // ✅ Ref for Invoice
  const invoiceRef = useRef(null);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        setLoading(true);
        // Since we don't have a single order endpoint yet, we fetch all and find the one we need
        const { data } = await api.get('/orders/myorders');
        
        const foundOrder = data.find((o: any) => o._id === orderId);
        
        if (foundOrder) {
          setOrder(foundOrder);
        } else {
          setError('Order not found.');
        }
      } catch (err) {
        console.error("Error fetching order details:", err);
        setError('Failed to load order details.');
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);

  // ✅ Handle Print Functionality
  const handlePrint = useReactToPrint({
    contentRef: invoiceRef,
    documentTitle: `Invoice_${order?._id}`,
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="text-center py-12">
        <div className="flex justify-center mb-4">
          <AlertCircle className="h-12 w-12 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-bold mb-4">{error || 'Order not found'}</h2>
        <Button asChild>
          <Link to="/dashboard/orders">Back to Orders</Link>
        </Button>
      </div>
    );
  }

  // Handle Case Sensitivity for Status
  const statusKey = Object.keys(statusConfig).find(
    key => key.toLowerCase() === (order.orderStatus || '').toLowerCase()
  ) || 'Processing';
  
  const statusInfo = statusConfig[statusKey];
  const isActive = !['Delivered', 'Cancelled'].includes(order.orderStatus);

  // Progress steps
  const steps = ['Processing', 'Shipped', 'Delivered'];
  const currentStep = {
    'Pending': 0,
    'Processing': 0,
    'Shipped': 1,
    'Delivered': 2,
    'Cancelled': -1,
  }[order.orderStatus] || 0;

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link to="/dashboard/orders">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Orders
            </Link>
          </Button>

          {/* ✅ Download Invoice Button */}
          <Button onClick={() => handlePrint()} variant="outline" className="gap-2 border-primary/20 hover:bg-primary/5">
             <Printer className="h-4 w-4" /> Download Invoice
          </Button>
      </div>

      {/* Order Header */}
      <Card className="border-border/50">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="font-mono text-lg">Order #{order._id}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
            <Badge
              variant={statusInfo.variant}
              className={`text-sm px-3 py-1`}
            >
              {statusInfo.label}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {/* Progress Steps (Only for active orders) */}
          {order.orderStatus !== 'Cancelled' && (
            <div className="mb-8 mt-2">
              <div className="flex items-center justify-between relative z-10">
                {steps.map((step, index) => (
                  <div
                    key={step}
                    className={`flex flex-col items-center ${
                      index <= currentStep ? 'text-primary' : 'text-muted-foreground'
                    }`}
                  >
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors duration-300 ${
                        index <= currentStep
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {index < currentStep ? '✓' : index + 1}
                    </div>
                    <span className="text-xs mt-2 font-medium">{step}</span>
                  </div>
                ))}
              </div>
              {/* Progress Bar Background */}
              <div className="relative -mt-6 mx-4 h-1 bg-muted rounded z-0">
                <div
                  className="absolute top-0 left-0 h-1 bg-primary rounded transition-all duration-500"
                  style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Delivery Timer */}
          {isActive && order.deliveryDeadline && (
            <div className="mb-2 p-4 bg-secondary/10 rounded-lg border border-secondary/20">
              <DeliveryTimer
                createdAt={order.createdAt}
                estimatedDelivery={order.deliveryDeadline}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Order Items */}
        <Card className="border-border/50 h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package className="h-5 w-5 text-primary" />
              Order Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {order.orderItems.map((item: any, index: number) => (
                <div key={index} className="flex gap-4">
                  <div className="h-16 w-16 rounded-lg bg-muted flex items-center justify-center overflow-hidden shrink-0 border">
                      {item.image || (item.product && item.product.image) ? (
                        <img 
                          src={item.image || item.product.image} 
                          alt="" 
                          className="h-full w-full object-cover"
                          onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                        />
                      ) : (
                        <Package className="h-6 w-6 text-muted-foreground" />
                      )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium line-clamp-2">{item.name}</p>
                    <p className="text-sm text-muted-foreground mt-1">Qty: {item.quantity}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                </div>
              ))}
            </div>

            <Separator className="my-6" />

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                {/* Back-calculating subtotal since backend stores total directly */}
                <span>{formatPrice(order.totalAmount / 1.18)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">GST (18%)</span>
                <span>{formatPrice(order.totalAmount - (order.totalAmount / 1.18))}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-green-600">Free</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>{formatPrice(order.totalAmount)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* Delivery Address */}
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="h-5 w-5 text-primary" />
                Delivery Address
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Handling Backend Address Structure */}
              {order.shippingAddress ? (
                  <>
                      <p className="font-semibold text-base mb-1">{order.user?.name || "Customer"}</p>
                      <p className="text-muted-foreground">
                        {order.shippingAddress.street}
                      </p>
                      <p className="text-muted-foreground">
                        {order.shippingAddress.city}
                      </p>
                      <div className="flex items-center gap-2 mt-3 text-sm font-medium">
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded">
                           Phone: {order.shippingAddress.phone}
                        </span>
                      </div>
                  </>
              ) : (
                  <p className="text-muted-foreground italic">Address details unavailable</p>
              )}
            </CardContent>
          </Card>

          {/* Payment Info */}
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="h-5 w-5 text-primary" />
                Payment Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center p-2 bg-muted/30 rounded">
                <span className="text-muted-foreground">Method</span>
                <span className="font-medium">
                  {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                </span>
              </div>
              <div className="flex justify-between items-center p-2 bg-muted/30 rounded">
                <span className="text-muted-foreground">Payment Status</span>
                <Badge
                  variant={order.paymentStatus === 'Paid' ? 'secondary' : 'outline'}
                  className={order.paymentStatus === 'Paid' ? 'bg-green-100 text-green-700' : 'text-orange-600 border-orange-200 bg-orange-50'}
                >
                  {order.paymentStatus}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ✅ HIDDEN INVOICE TEMPLATE (ONLY FOR PRINTING) */}
      <div style={{ display: "none" }}>
        <div ref={invoiceRef} className="p-8 bg-white text-black font-sans">
             {/* Invoice Header */}
             <div className="flex justify-between items-start border-b pb-4 mb-4">
                 <div>
                     <h2 className="text-2xl font-bold text-blue-600">Tech_Masters</h2>
                     <p className="text-sm text-gray-500">Invoice #{order._id.slice(-6).toUpperCase()}</p>
                     <p className="text-sm text-gray-500">Date: {new Date(order.createdAt).toLocaleDateString()}</p>
                 </div>
                 <div className="text-right">
                     <div className={`text-sm px-3 py-1 font-bold inline-block rounded ${order.paymentStatus === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                         {order.paymentStatus?.toUpperCase() || 'PENDING'}
                     </div>
                     <p className="text-xs text-gray-500 mt-1">{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online'}</p>
                 </div>
             </div>

             {/* Customer Details Grid */}
             <div className="grid grid-cols-2 gap-6 mb-8">
                 <div>
                     <h3 className="font-bold text-gray-900 mb-2 border-b w-fit">Billed To:</h3>
                     <p className="font-medium">{order.user?.name}</p>
                     <p className="text-sm text-gray-600 flex items-center gap-1"><Mail className="h-3 w-3"/> {order.user?.email}</p>
                 </div>
                 <div>
                     <h3 className="font-bold text-gray-900 mb-2 border-b w-fit">Shipped To:</h3>
                     <div className="text-sm text-gray-600">
                        <p>{order.shippingAddress?.street}</p>
                        <p>{order.shippingAddress?.city}</p>
                        <p>India</p>
                     </div>
                     <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                         <Phone className="h-3 w-3"/> {order.shippingAddress?.phone}
                     </p>
                 </div>
             </div>

             {/* Order Items Table */}
             <div className="mb-6">
                 <table className="w-full text-sm text-left border-collapse">
                     <thead className="bg-gray-100 text-gray-700">
                         <tr>
                             <th className="px-3 py-2 border">Item</th>
                             <th className="px-3 py-2 border text-center">Qty</th>
                             <th className="px-3 py-2 border text-right">Price</th>
                             <th className="px-3 py-2 border text-right">Total</th>
                         </tr>
                     </thead>
                     <tbody>
                         {order.orderItems.map((item: any, index: number) => (
                             <tr key={index}>
                                 <td className="px-3 py-3 border">
                                     <p className="font-medium text-gray-900">{item.name}</p>
                                 </td>
                                 <td className="px-3 py-3 border text-center">{item.quantity}</td>
                                 <td className="px-3 py-3 border text-right">{formatPrice(item.price)}</td>
                                 <td className="px-3 py-3 border text-right font-medium">{formatPrice(item.price * item.quantity)}</td>
                             </tr>
                         ))}
                     </tbody>
                 </table>
             </div>

             {/* Total Calculation */}
             <div className="flex justify-end">
                <div className="w-1/2">
                    <div className="flex justify-between items-center mb-2 border-b pb-1">
                        <span className="text-gray-600">Subtotal</span>
                        <span className="font-medium">{formatPrice(order.totalAmount / 1.18)}</span>
                    </div>
                    <div className="flex justify-between items-center mb-2 border-b pb-1">
                        <span className="text-gray-600">GST (18%)</span>
                        <span className="font-medium">{formatPrice(order.totalAmount - (order.totalAmount / 1.18))}</span>
                    </div>
                    <div className="flex justify-between items-center mb-2 border-b pb-1">
                        <span className="text-gray-600">Shipping</span>
                        <span className="font-medium text-green-600">Free</span>
                    </div>
                    <div className="flex justify-between items-center text-lg font-bold mt-2">
                        <span>Grand Total</span>
                        <span>{formatPrice(order.totalAmount)}</span>
                    </div>
                </div>
             </div>

             {/* Footer Note */}
             <div className="mt-12 text-center text-xs text-gray-400 border-t pt-4">
                 <p>Thank you for shopping with Tech_Masters.</p>
                 <p>Authorized Computer Generated Invoice</p>
             </div>
        </div>
      </div>

    </div>
  );
};

export default OrderDetail;