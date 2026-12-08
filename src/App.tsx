import React from 'react';
import { Layout } from './components/Layout.tsx';
import { getCategoryRouteSlug, StoreProvider, useStore } from './context/StoreContext.tsx';
import {
  CustomerAccountPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/AuthAccountPages.tsx';
import { CartPage, WishlistPage } from './pages/CartWishlistPage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AboutPage, ContactPage, PolicyPage, PolicySlug } from './pages/InfoAndPolicyPages.tsx';
import { ProductDetailsPage } from './pages/ProductDetailsPage.tsx';
import { SellerRegistrationPage } from './pages/SellerRegistrationPage.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.tsx';
import { SellerDashboardPage } from './pages/seller/SellerDashboardPage.tsx';
import { SellerLoginPage } from './pages/seller/SellerLoginPage.tsx';

function StorefrontRoutes() {
  const { currentPath, currentSearch, categories } = useStore();
  const normalized = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');

  if (normalized === '/') return <HomePage />;
  if (normalized === '/products') return <CatalogPage />;
  if (normalized === '/categories') return <CatalogPage directoryMode />;

  const matchedDynamicCategory = categories.find((c) => `/${c.slug}` === normalized);
  const categorySlug = getCategoryRouteSlug(normalized) || matchedDynamicCategory?.slug || null;
  if (categorySlug) {
    return <CatalogPage key={categorySlug} fixedCategory={categorySlug} />;
  }

  if (normalized.startsWith('/product/')) {
    const productId = normalized.slice('/product/'.length);
    return <ProductDetailsPage key={productId} productId={productId} />;
  }

  if (normalized === '/cart') return <CartPage />;
  if (normalized === '/wishlist') return <WishlistPage />;
  if (normalized === '/login') return <LoginPage />;
  if (normalized === '/register') return <RegisterPage />;
  if (normalized === '/forgot-password') return <ForgotPasswordPage />;
  if (normalized === '/reset-password') return <ResetPasswordPage />;
  if (normalized === '/verify-email') return <VerifyEmailPage />;
  if (normalized === '/account') {
    const tabParam = new URLSearchParams(currentSearch).get('tab');
    const validAccountTabs = [
      'overview',
      'profile',
      'orders',
      'payments',
      'returns',
      'wishlist',
      'reviews',
      'rewards',
      'addresses',
      'notifications',
      'support',
      'recent',
    ] as const;
    const matchedTab = validAccountTabs.find((t) => t === tabParam);
    return <CustomerAccountPage initialTab={matchedTab} />;
  }
  if (normalized === '/orders') return <CustomerAccountPage initialTab="orders" />;
  if (normalized === '/seller-register') return <SellerRegistrationPage />;
  if (normalized === '/contact') return <ContactPage />;
  if (normalized === '/about') return <AboutPage />;

  const policyRoutes: PolicySlug[] = [
    'privacy-policy',
    'terms-of-service',
    'return-policy',
    'shipping-policy',
    'seller-policy',
  ];
  const matchedPolicy = policyRoutes.find((slug) => normalized === `/${slug}`);
  if (matchedPolicy) {
    return <PolicyPage slug={matchedPolicy} />;
  }

  return <HomePage />;
}

function AppShell() {
  const { currentPath } = useStore();
  const normalized = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');

  if (normalized === '/admin/login') {
    return <AdminLoginPage />;
  }
  if (normalized === '/admin' || normalized.startsWith('/admin/')) {
    return <AdminDashboardPage />;
  }
  if (normalized === '/seller/login') {
    return <SellerLoginPage />;
  }
  if (normalized === '/seller' || normalized.startsWith('/seller/')) {
    return <SellerDashboardPage />;
  }

  return (
    <Layout>
      <StorefrontRoutes />
    </Layout>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
