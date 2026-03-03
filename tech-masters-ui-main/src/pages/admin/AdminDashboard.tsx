import React, { useEffect, useState, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { 
  Package, Clock, CheckCircle, TrendingUp, Truck, Loader2, 
  Eye, Printer, Mail, Phone, Upload, Search, Trash2, LayoutGrid, List 
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
// @ts-ignore
import api from '@/api/axios'; 

const formatPrice = (price: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Delivered': return 'bg-green-100 text-green-700 hover:bg-green-100';
    case 'Shipped': return 'bg-blue-100 text-blue-700 hover:bg-blue-100';
    case 'Processing': return 'bg-yellow-100 text-yellow-700 hover:bg-yellow-100';
    case 'Cancelled': return 'bg-red-100 text-red-700 hover:bg-red-100';
    default: return 'bg-gray-100 text-gray-700 hover:bg-gray-100';
  }
};

const AdminDashboard = () => {
  // --- TABS STATE ---
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' or 'products'

  // --- ORDERS STATE ---
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any>(null); 
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const invoiceRef = useRef(null); 

  // --- PRODUCTS STATE ---
  const [products, setProducts] = useState<any[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- STATS STATE ---
  const [stats, setStats] = useState({
    totalOrders: 0,
    pending: 0,
    delivered: 0,
    revenue: 0
  });

  // ==========================
  // 1. FETCH ORDERS
  // ==========================
  const fetchOrders = async () => {
    try {
      setOrdersLoading(true);
      const { data } = await api.get('/orders'); 
      const sortedOrders = data.sort((a: any, b: any) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setOrders(sortedOrders);
      calculateStats(sortedOrders);
    } catch (error) {
      console.error("Failed to fetch admin orders:", error);
    } finally {
      setOrdersLoading(false);
    }
  };

  const calculateStats = (data: any[]) => {
    const totalOrders = data.length;
    const pending = data.filter(o => ['Processing', 'Pending'].includes(o.orderStatus)).length;
    const delivered = data.filter(o => o.orderStatus === 'Delivered').length;
    const revenue = data.reduce((acc, order) => acc + (order.totalAmount || 0), 0);
    setStats({ totalOrders, pending, delivered, revenue });
  };

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
        setOrders(prev => prev.map(o => 
            o._id === orderId ? { ...o, orderStatus: newStatus } : o
        ));
        await api.put(`/orders/${orderId}/${newStatus}`);
        fetchOrders(); 
    } catch (error) {
       console.error("Update failed:", error);
       alert("Failed to update status.");
       fetchOrders(); 
    }
  };

  // ==========================
  // 2. FETCH PRODUCTS
  // ==========================
  const fetchProducts = async () => {
    try {
        setProductsLoading(true);
        const { data } = await api.get('/products');
        setProducts(data);
    } catch (error) {
        console.error("Failed to fetch products:", error);
    } finally {
        setProductsLoading(false);
    }
  };

  // Upload Logic
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
        setUploading(true);
        const response = await api.post('/products/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        alert(`Success! ${response.data.count} products added/updated.`);
        fetchProducts(); // Refresh list after upload
    } catch (error: any) {
        console.error('Upload failed', error);
        alert(error.response?.data?.message || 'Upload failed.');
    } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // ✅ NEW: DELETE ALL PRODUCTS LOGIC
  const handleDeleteAllProducts = async () => {
    if (!window.confirm("⚠️ WARNING: Are you sure you want to delete ALL products?\nThis action cannot be undone!")) return;

    try {
        setProductsLoading(true);
        await api.delete('/products/delete-all'); // Matches your new backend route
        setProducts([]);
        alert("All products deleted successfully.");
    } catch (error) {
        console.error("Delete all failed:", error);
        alert("Failed to delete all products.");
    } finally {
        setProductsLoading(false);
    }
  };

  // Delete Single Product Logic
  const handleDeleteProduct = async (id: string) => {
      if(!window.confirm("Are you sure you want to delete this product?")) return;
      try {
          await api.delete(`/products/${id}`); 
          setProducts(prev => prev.filter(p => p._id !== id));
      } catch (error) {
          alert("Failed to delete product");
      }
  };

  // ==========================
  // 3. EFFECTS & HELPERS
  // ==========================
  useEffect(() => {
    fetchOrders();
    fetchProducts();
  }, []);

  const handlePrint = useReactToPrint({
    contentRef: invoiceRef,
    documentTitle: `Invoice_${selectedOrder?._id}`,
  });

  const openInvoice = (order: any) => {
    setSelectedOrder(order);
    setIsSheetOpen(true);
  };

  // Filter products for search
  const filteredProducts = products.filter(p => 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (ordersLoading && products.length === 0) {
    return (
        <div className="flex justify-center items-center h-96">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* HEADER & TABS CONTROLLER */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-muted-foreground text-sm">Manage your store efficiently.</p>
        </div>

        {/* Custom Tab Switcher */}
        <div className="flex p-1 bg-muted rounded-lg">
            <button 
                onClick={() => setActiveTab('orders')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'orders' ? 'bg-white shadow text-primary' : 'text-muted-foreground hover:text-primary'}`}
            >
                Orders
            </button>
            <button 
                onClick={() => setActiveTab('products')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'products' ? 'bg-white shadow text-primary' : 'text-muted-foreground hover:text-primary'}`}
            >
                Products
            </button>
        </div>
      </div>

      {/* ==========================
          TAB 1: ORDERS CONTENT
         ========================== */}
      {activeTab === 'orders' && (
        <div className="space-y-6 animate-in fade-in zoom-in duration-300">
            {/* Stats Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border-border/50">
                    <CardContent className="p-6 flex justify-between items-center">
                    <div><p className="text-sm text-muted-foreground">Total Orders</p><p className="text-2xl font-bold text-primary">{stats.totalOrders}</p></div>
                    <Package className="h-8 w-8 text-primary/50" />
                    </CardContent>
                </Card>
                <Card className="border-border/50">
                    <CardContent className="p-6 flex justify-between items-center">
                    <div><p className="text-sm text-muted-foreground">Pending</p><p className="text-2xl font-bold text-orange-600">{stats.pending}</p></div>
                    <Clock className="h-8 w-8 text-orange-600/50" />
                    </CardContent>
                </Card>
                <Card className="border-border/50">
                    <CardContent className="p-6 flex justify-between items-center">
                    <div><p className="text-sm text-muted-foreground">Delivered</p><p className="text-2xl font-bold text-green-600">{stats.delivered}</p></div>
                    <CheckCircle className="h-8 w-8 text-green-600/50" />
                    </CardContent>
                </Card>
                <Card className="border-border/50">
                    <CardContent className="p-6 flex justify-between items-center">
                    <div><p className="text-sm text-muted-foreground">Revenue</p><p className="text-2xl font-bold text-blue-600">{formatPrice(stats.revenue)}</p></div>
                    <TrendingUp className="h-8 w-8 text-blue-600/50" />
                    </CardContent>
                </Card>
            </div>

            {/* Orders List */}
            <Card className="border-border/50">
                <CardHeader><CardTitle>Recent Orders</CardTitle></CardHeader>
                <CardContent className="p-0">
                <div className="divide-y divide-border">
                    {orders.map(order => (
                    <div key={order._id} className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-muted/20 transition-colors">
                        <div className="flex-1 cursor-pointer" onClick={() => openInvoice(order)}>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono font-bold text-lg">#{order._id.slice(-6).toUpperCase()}</span>
                            <Badge className={getStatusColor(order.orderStatus)} variant="secondary">{order.orderStatus}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-1">{order.user?.name || "Guest"} • {new Date(order.createdAt).toLocaleDateString()}</p>
                        <p className="text-sm font-medium">{order.orderItems.length} Items • {formatPrice(order.totalAmount)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => openInvoice(order)}><Eye className="h-4 w-4 mr-1" /> Details</Button>
                        {(order.orderStatus === 'Processing' || order.orderStatus === 'Pending') && (
                            <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => handleUpdateStatus(order._id, 'Shipped')}><Truck className="h-4 w-4 mr-1" /> Ship</Button>
                        )}
                        {order.orderStatus === 'Shipped' && (
                            <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => handleUpdateStatus(order._id, 'Delivered')}><CheckCircle className="h-4 w-4 mr-1" /> Deliver</Button>
                        )}
                        </div>
                    </div>
                    ))}
                </div>
                </CardContent>
            </Card>
        </div>
      )}

      {/* ==========================
          TAB 2: PRODUCTS CONTENT
         ========================== */}
      {activeTab === 'products' && (
        <div className="space-y-6 animate-in fade-in zoom-in duration-300">
            
            {/* Action Bar */}
            <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-card p-4 rounded-lg border shadow-sm">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search products..." 
                        className="pl-9"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                
                {/* Upload & Delete Buttons */}
                <div className="flex gap-2">
                    {/* ✅ DELETE ALL BUTTON ADDED HERE */}
                    {products.length > 0 && (
                        <Button 
                            variant="destructive" 
                            onClick={handleDeleteAllProducts}
                            disabled={productsLoading}
                        >
                            <Trash2 className="mr-2 h-4 w-4" /> Delete All
                        </Button>
                    )}

                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept=".csv"
                        onChange={handleFileUpload}
                    />
                    <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                        {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                        {uploading ? 'Importing...' : 'Import CSV'}
                    </Button>
                </div>
            </div>

            {/* Products Table */}
            <Card className="border-border/50">
                <CardContent className="p-0">
                    <div className="relative w-full overflow-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs uppercase bg-muted/50 text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3">Product</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">Price</th>
                                    <th className="px-4 py-3 text-center">Stock</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {productsLoading ? (
                                    <tr><td colSpan={5} className="p-8 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto"/></td></tr>
                                ) : filteredProducts.length === 0 ? (
                                    <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No products found. Import a CSV to get started.</td></tr>
                                ) : (
                                    filteredProducts.map((product) => (
                                        <tr key={product._id} className="hover:bg-muted/10">
                                            <td className="px-4 py-3 font-medium flex items-center gap-3">
                                                {product.images && product.images[0] && (
                                                    <img src={product.images[0]} alt="" className="h-10 w-10 rounded object-cover border" />
                                                )}
                                                <span className="line-clamp-1">{product.name}</span>
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">{product.category}</td>
                                            <td className="px-4 py-3 font-semibold">{formatPrice(product.finalPrice || product.price)}</td>
                                            <td className="px-4 py-3 text-center">
                                                <Badge variant="outline">{product.stock || 0}</Badge>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => handleDeleteProduct(product._id)}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
      )}

      {/* INVOICE SHEET (Shared) */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader className="mb-6">
            <SheetTitle className="flex justify-between items-center">
                Order Invoice
                <Button size="sm" variant="outline" onClick={() => handlePrint()}>
                    <Printer className="h-4 w-4 mr-2" /> Print
                </Button>
            </SheetTitle>
            <SheetDescription>#{selectedOrder?._id.slice(-6).toUpperCase()}</SheetDescription>
          </SheetHeader>
          
          {selectedOrder && (
            <div ref={invoiceRef} className="p-8 bg-white text-black border rounded-lg shadow-sm print:shadow-none print:border-0 print:p-0">
                <div className="flex justify-between border-b pb-4 mb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-blue-600">Tech_Masters</h2>
                        <p className="text-sm text-gray-500">Invoice #{selectedOrder._id.slice(-6).toUpperCase()}</p>
                    </div>
                    <div className="text-right">
                         <p className="font-bold">{new Date(selectedOrder.createdAt).toLocaleDateString()}</p>
                    </div>
                </div>
                
                <div className="mb-6">
                    <p className="font-semibold">Billed To:</p>
                    <p>{selectedOrder.user?.name}</p>
                    <p className="text-sm text-gray-500">{selectedOrder.user?.email}</p>
                </div>
                <table className="w-full text-sm mb-6">
                    <thead className="border-b"><tr><th className="text-left py-2">Item</th><th className="text-right py-2">Total</th></tr></thead>
                    <tbody>
                        {selectedOrder.orderItems.map((item: any, idx: number) => (
                            <tr key={idx} className="border-b"><td className="py-2">{item.name} x {item.quantity}</td><td className="text-right py-2">{formatPrice(item.price * item.quantity)}</td></tr>
                        ))}
                    </tbody>
                </table>
                <div className="flex justify-between font-bold text-lg">
                    <span>Total</span><span>{formatPrice(selectedOrder.totalAmount)}</span>
                </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default AdminDashboard;