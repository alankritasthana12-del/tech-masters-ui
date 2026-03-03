import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  User,
  ChevronDown,
  Menu,
  X,
  LogOut,
  Package,
  MapPin,
  Settings,
  Cpu,
  Gauge,
  CircuitBoard,
  Bot,
  Cable,
  Battery,
  Wrench,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { useCart, useAuth, useSearch } from '@/context/AppContext';
import { categories } from '@/data/mockData';

const categoryIcons: Record<string, React.ElementType> = {
  'sensors': Gauge,
  'microcontrollers': Cpu,
  'boards-modules': CircuitBoard,
  'robotics': Bot,
  'wires-cables': Cable,
  'power-supplies': Battery,
  'tools-equipment': Wrench,
  'electronic-components': Zap,
};

export const Navbar: React.FC = () => {
  // ✅ Use Global Search State
  const { query, setQuery } = useSearch();
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { itemCount } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Navigate to products page to show results
    if (query.trim()) {
      navigate(`/products`);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-primary">
              <Cpu className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground hidden sm:block">
              Tech<span className="text-secondary">_Masters</span>
            </span>
          </Link>

          {/* Search Bar - Desktop */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search sensors, boards, modules..."
                className="w-full pl-10 pr-4 bg-muted/50 border-border focus:bg-background"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </form>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {/* Categories Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-1">
                  Categories
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {categories.map((category) => {
                  const IconComponent = categoryIcons[category.slug] || Cpu;
                  return (
                    <DropdownMenuItem key={category.id} asChild>
                      <Link
                        to={`/products?category=${category.slug}`}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <IconComponent className="h-4 w-4 text-primary" />
                        <span>{category.name}</span>
                        <Badge variant="secondary" className="ml-auto text-xs">
                          {category.productCount}
                        </Badge>
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Cart */}
            <Button variant="ghost" size="icon" className="relative" onClick={() => navigate('/cart')}>
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <Badge
                  className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-secondary text-secondary-foreground text-xs font-bold"
                >
                  {itemCount}
                </Badge>
              )}
            </Button>

            {/* User Menu */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <div className="h-8 w-8 rounded-full gradient-primary flex items-center justify-center">
                      <span className="text-sm font-semibold text-primary-foreground">
                        {user?.name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium">{user?.name}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="cursor-pointer">
                      <User className="mr-2 h-4 w-4" />
                      My Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard/orders" className="cursor-pointer">
                      <Package className="mr-2 h-4 w-4" />
                      My Orders
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard/addresses" className="cursor-pointer">
                      <MapPin className="mr-2 h-4 w-4" />
                      Addresses
                    </Link>
                  </DropdownMenuItem>
                  
                  {/* Admin Link - FIXED TYPE ERROR HERE using (user as any) */}
                  {(user as any)?.role === 'admin' && (
                     <DropdownMenuItem asChild>
                        <Link to="/admin" className="cursor-pointer text-blue-600 font-semibold">
                           <Gauge className="mr-2 h-4 w-4" />
                           Admin Dashboard
                        </Link>
                     </DropdownMenuItem>
                  )}
                  
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="cursor-pointer text-destructive focus:text-destructive"
                    onClick={logout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button variant="cta" onClick={() => navigate('/signup')}>
                  Sign Up
                </Button>
              </div>
            )}
          </nav>

          {/* Mobile Navigation */}
          <div className="flex lg:hidden items-center gap-2">
            <Button variant="ghost" size="icon" className="relative" onClick={() => navigate('/cart')}>
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <Badge
                  className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-secondary text-secondary-foreground text-xs font-bold"
                >
                  {itemCount}
                </Badge>
              )}
            </Button>

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80">
                <SheetHeader>
                  <SheetTitle className="text-left">
                    Tech<span className="text-secondary">_Masters</span>
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-6 flex flex-col gap-4">
                  {/* Mobile Search */}
                  <form onSubmit={handleSearch} className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search products..."
                      className="pl-10"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </form>

                  {/* Categories */}
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-muted-foreground mb-2">Categories</p>
                    {categories.map((category) => {
                      const IconComponent = categoryIcons[category.slug] || Cpu;
                      return (
                        <Link
                          key={category.id}
                          to={`/products?category=${category.slug}`}
                          className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <IconComponent className="h-4 w-4 text-primary" />
                          <span className="text-sm">{category.name}</span>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Auth Section */}
                  <div className="border-t pt-4 mt-4">
                    {isAuthenticated ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 px-3 py-2">
                          <div className="h-10 w-10 rounded-full gradient-primary flex items-center justify-center">
                            <span className="text-sm font-semibold text-primary-foreground">
                              {user?.name?.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium">{user?.name}</p>
                            <p className="text-xs text-muted-foreground">{user?.email}</p>
                          </div>
                        </div>
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <User className="h-4 w-4" />
                          <span>My Profile</span>
                        </Link>
                        <Link
                          to="/dashboard/orders"
                          className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <Package className="h-4 w-4" />
                          <span>My Orders</span>
                        </Link>
                        
                        {/* Mobile Admin Link - FIXED TYPE ERROR HERE TOO */}
                        {(user as any)?.role === 'admin' && (
                             <Link
                             to="/admin"
                             className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted text-blue-600"
                             onClick={() => setMobileMenuOpen(false)}
                           >
                             <Gauge className="h-4 w-4" />
                             <span>Admin Dashboard</span>
                           </Link>
                        )}

                        <button
                          className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted w-full text-destructive"
                          onClick={() => {
                            logout();
                            setMobileMenuOpen(false);
                          }}
                        >
                          <LogOut className="h-4 w-4" />
                          <span>Logout</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            navigate('/login');
                            setMobileMenuOpen(false);
                          }}
                        >
                          Login
                        </Button>
                        <Button
                          variant="cta"
                          className="w-full"
                          onClick={() => {
                            navigate('/signup');
                            setMobileMenuOpen(false);
                          }}
                        >
                          Sign Up
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
};