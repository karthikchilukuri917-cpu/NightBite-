import React, { useEffect, useState } from "react";
import "./Phase4Analytics.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const formatINR = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

function getErrorMessage(data, fallback) {
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) {
    return data.detail.map((item) => item.msg).filter(Boolean).join(", ");
  }
  return fallback;
}

export default function InsightsPanel({ token, onUnauthorized }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError("Sign in again to load restaurant insights.");
      return undefined;
    }

    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/restaurant/analytics/insights?days=${days}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          }
        );

        if (response.status === 401) {
          onUnauthorized();
          return;
        }

        const result = await response.json();
        if (!response.ok) {
          throw new Error(
            getErrorMessage(result, "Could not load insights data.")
          );
        }
        setData(result);
      } catch (loadError) {
        if (loadError.name !== "AbortError") {
          setError(loadError.message || "Could not load insights data.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    load();
    return () => controller.abort();
  }, [days, onUnauthorized, token]);

  const topItems = data?.top_items || [];
  const peakHours = data?.peak_hours || [];
  const maxItemRevenue = Math.max(
    ...topItems.map((item) => Number(item.revenue) || 0),
    1
  );
  const maxHourOrders = Math.max(
    ...peakHours.map((slot) => Number(slot.orders) || 0),
    1
  );

  return (
    <section className="nb-p4-wrap" aria-labelledby="insights-title">
      <header className="nb-p4-header">
        <div>
          <h2 id="insights-title" className="nb-p4-title">
            Customer &amp; Food Insights
          </h2>
          <p className="nb-p4-sub">
            Track repeat diners, top-performing dishes, and peak ordering hours.
          </p>
        </div>
        <div className="nb-p4-pill-group" aria-label="Analytics date range">
          {[7, 30, 90].map((period) => (
            <button
              key={period}
              type="button"
              className={`nb-p4-pill${days === period ? " is-active" : ""}`}
              onClick={() => setDays(period)}
              disabled={loading && days === period}
              aria-pressed={days === period}
            >
              Last {period}d
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <div className="nb-p4-card" role="status">Loading analytics...</div>
      ) : error ? (
        <div className="nb-p4-card" role="alert" style={{ color: "#fca5a5" }}>
          {error}
        </div>
      ) : (
        <>
          <div className="nb-p4-kpis">
            <div className="nb-p4-kpi">
              <span>Orders in period</span>
              <strong>{data?.total_orders ?? 0}</strong>
            </div>
            <div className="nb-p4-kpi">
              <span>Unique customers</span>
              <strong>{data?.unique_customers ?? 0}</strong>
            </div>
            <div className="nb-p4-kpi">
              <span>Repeat customers</span>
              <strong className="is-gold">{data?.repeat_customers ?? 0}</strong>
            </div>
            <div className="nb-p4-kpi">
              <span>Repeat rate</span>
              <strong className="is-gold">{data?.repeat_rate ?? 0}%</strong>
            </div>
            <div className="nb-p4-kpi">
              <span>Avg. spend / customer</span>
              <strong>{formatINR(data?.avg_spend_per_customer)}</strong>
            </div>
          </div>

          <div className="nb-p4-grid">
            <section className="nb-p4-card" aria-labelledby="top-dishes-title">
              <h3 id="top-dishes-title">Top Performing Dishes</h3>
              {topItems.length === 0 ? (
                <p className="nb-p4-sub">No dish sales in this period yet.</p>
              ) : (
                topItems.map((item) => {
                  const revenue = Number(item.revenue) || 0;
                  return (
                    <div className="nb-p4-bar-row" key={item.name}>
                      <div className="nb-p4-bar-meta">
                        <span>
                          {item.name}
                          {" "}
                          <small style={{ color: "#888" }}>
                            ({Number(item.qty) || 0} sold)
                          </small>
                        </span>
                        <strong style={{ color: "#d8bb77" }}>
                          {formatINR(revenue)}
                        </strong>
                      </div>
                      <div className="nb-p4-bar-track">
                        <div
                          className="nb-p4-bar-fill"
                          style={{
                            width: `${Math.max(4, (revenue / maxItemRevenue) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </section>

            <section className="nb-p4-card" aria-labelledby="peak-hours-title">
              <h3 id="peak-hours-title">Peak Ordering Hours (IST)</h3>
              {peakHours.length === 0 ? (
                <p className="nb-p4-sub">Not enough order data yet.</p>
              ) : (
                peakHours.map((slot) => {
                  const count = Number(slot.orders) || 0;
                  return (
                    <div className="nb-p4-bar-row" key={slot.hour}>
                      <div className="nb-p4-bar-meta">
                        <span>{slot.hour}</span>
                        <strong>{count} orders</strong>
                      </div>
                      <div className="nb-p4-bar-track">
                        <div
                          className="nb-p4-bar-fill"
                          style={{
                            width: `${Math.max(6, (count / maxHourOrders) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
