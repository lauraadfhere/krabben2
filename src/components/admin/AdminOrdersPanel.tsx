'use client';

import {useState} from 'react';
import type {OrderDocument, OrderStatus} from '@/lib/store/types';

const orderStatuses: OrderStatus[] = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'fulfilled',
  'cancelled',
];

export function AdminOrdersPanel({
  initialOrders,
  messages,
}: {
  initialOrders: OrderDocument[];
  messages: {
    orders: string;
    noOrders: string;
    status: string;
    tryAgain: string;
  };
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [error, setError] = useState('');

  async function updateOrder(orderId: string, status: OrderStatus) {
    setError('');
    const response = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({status}),
    });
    const result = (await response.json()) as {error?: string};
    if (!response.ok) {
      setError(result.error ?? messages.tryAgain);
      return;
    }
    setOrders((current) =>
      current.map((order) => (order.$id === orderId ? {...order, status} : order)),
    );
  }

  return (
    <section className="dashboard-section order-section">
      <div className="dashboard-section-heading">
        <h1>{messages.orders}</h1>
        <span className="dashboard-count">{orders.length}</span>
      </div>
      {error ? (
        <p className="shelf-message" role="alert">
          {error}
        </p>
      ) : null}
      {orders.length === 0 && <p className="shelf-message">{messages.noOrders}</p>}
      <div className="dashboard-list order-list">
        {orders.map((order) => (
          <article className="order-row" key={order.$id}>
            <div className="order-summary">
              <strong>{order.orderNumber}</strong>
              <span>{order.customerEmail}</span>
              <span>
                {new Intl.NumberFormat(undefined, {
                  style: 'currency',
                  currency: order.currency,
                }).format(order.totalMinor / 100)}
              </span>
            </div>
            <label>
              <span className="visually-hidden">
                {messages.status}: {order.orderNumber}
              </span>
              <select
                value={order.status}
                onChange={(event) => updateOrder(order.$id, event.target.value as OrderStatus)}
              >
                {orderStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          </article>
        ))}
      </div>
    </section>
  );
}