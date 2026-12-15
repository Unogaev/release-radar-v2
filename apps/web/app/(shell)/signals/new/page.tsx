import { makeTx } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import { createSignal } from "./actions";

function Field({ label, name, type = "text", step, defaultValue, placeholder }: {
  label: string; name: string; type?: string; step?: string; defaultValue?: string; placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs text-rr-text-dim mb-1">{label}</label>
      <input
        name={name}
        type={type}
        step={step}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="w-full bg-rr-surface border border-rr-hair rounded px-3 py-2 text-sm text-black placeholder:text-rr-muted focus:outline-none focus:border-rr-accent"
      />
    </div>
  );
}

function Check({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm text-rr-text-dim">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="accent-rr-accent" />
      {label}
    </label>
  );
}

function Select({ label, name, options, defaultValue }: {
  label: string; name: string; options: { value: string; label: string }[]; defaultValue?: string;
}) {
  return (
    <div>
      <label className="block text-xs text-rr-text-dim mb-1">{label}</label>
      <select
        name={name}
        defaultValue={defaultValue}
        className="w-full bg-rr-surface border border-rr-hair rounded px-3 py-2 text-sm text-black placeholder:text-rr-muted focus:outline-none focus:border-rr-accent"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-rr-hair rounded-lg p-4 space-y-3">
      <div className="text-xs uppercase tracking-widest text-rr-accent">{title}</div>
      {children}
    </div>
  );
}

export default function NewSignalPage() {
  const tx = makeTx(getServerLang());
  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="font-display text-2xl text-white">{tx("New signal", "Nueva señal", "Новый сигнал")}</h1>
        <p className="text-sm text-rr-text-dim mt-1">
          {tx("Every field here feeds a hard gate directly. The engine never fills in gaps.", "Every field here feeds a hard gate directly. The engine never fills in gaps.", "Каждое поле здесь — прямой вход в hard gate. Ничего не додумывается движком.")}
        </p>
      </header>

      <form action={createSignal} className="space-y-4">
        <Section title={tx("Product identification", "Product identification", "Идентификация продукта")}>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tx("Brand", "Brand", "Бренд")} name="brand" />
            <Field label={tx("Model", "Model", "Модель")} name="model" />
            <Field label={tx("Category", "Category", "Категория")} name="category" placeholder="gaming / watch / sneakers..." />
            <Field label={tx("Variant (size/color)", "Variant (size/color)", "Вариант (размер/цвет)")} name="variantLabel" />
            <Field label="SKU / reference / UPC" name="identifier" />
            <Field label="ZIP" name="zip" placeholder="33160" defaultValue="33160" />
          </div>
        </Section>

        <Section title={tx("Availability (evidence)", "Availability (evidence)", "Доступность (evidence)")}>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label={tx("Source type", "Source type", "Тип источника")}
              name="sourceType"
              defaultValue="official"
              options={[
                { value: "official", label: tx("official — direct source", "official — direct source", "official — прямой источник") },
                { value: "market", label: tx("market — marketplace/auction", "market — marketplace/auction", "market — маркетплейс/аукцион") },
                { value: "signal", label: tx("signal — social/aggregator", "signal — social/aggregator", "signal — соцсети/агрегатор") },
              ]}
            />
            <Field label="Metadata status" name="metadataStatus" placeholder="Pre-order / InStock..." />
            <Field label="Visible UI status" name="visibleUiStatus" placeholder="Coming Soon / Ready to ship..." />
            <Select
              label="CTA state"
              name="ctaState"
              defaultValue="disabled"
              options={[
                { value: "absent", label: "absent" },
                { value: "disabled", label: "disabled" },
                { value: "enabled", label: "enabled" },
              ]}
            />
            <Field label={tx("Seller of record", "Seller of record", "Продавец (seller of record)")} name="sellerOfRecord" />
            <Field label={tx("Allowed sellers (comma-separated)", "Allowed sellers (comma-separated)", "Разрешённые продавцы (через запятую)")} name="allowedSellers" />
            <Field label={tx("Direct link (checkout/raffle/dealer)", "Direct link (checkout/raffle/dealer)", "Прямая ссылка (checkout/raffle/dealer)")} name="evidenceUrl" placeholder="https://..." />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Check label={tx("Variant confirmed available", "Variant confirmed available", "Вариант подтверждён доступным")} name="variantAvailable" />
            <Check label={tx("Shipping available", "Shipping available", "Доставка доступна")} name="shippingAvailable" />
            <Check label={tx("Pickup available", "Pickup available", "Самовывоз доступен")} name="pickupAvailable" />
            <Check label={tx("Add to Cart worked", "Add to Cart worked", "Add to Cart сработал")} name="cartSucceeded" />
            <Check label={tx("Reached checkout", "Reached checkout", "Дошёл до checkout")} name="reachedCheckout" />
            <Check label={tx("Problem retailer (needs E4)", "Problem retailer (needs E4)", "Проблемный retailer (требует E4)")} name="isProblematicRetailer" />
          </div>
        </Section>

        <Section title={tx("Economics", "Economics", "Экономика")}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Retail price ($)" name="retailPrice" type="number" step="0.01" />
            <Field label="Max buy price ($)" name="maxBuyPrice" type="number" step="0.01" />
            <Field label="Quantity limit" name="quantityLimit" type="number" />
            <Select
              label={tx("Price category (for override)", "Price category (for override)", "Категория цены (для override)")}
              name="priceCategory"
              defaultValue="other"
              options={[
                { value: "other", label: tx("regular", "regular", "обычная") },
                { value: "watch", label: tx("watch", "watch", "часы") },
                { value: "automotive", label: tx("car", "car", "автомобиль") },
                { value: "expensive_tech", label: tx("expensive tech", "expensive tech", "дорогая техника") },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Check label={tx("This is a resale scenario", "This is a resale scenario", "Это resale-сценарий")} name="isResaleScenario" />
            <Check label={tx("Has completed sales / confirmed client", "Has completed sales / confirmed client", "Есть completed sales / подтверждённый клиент")} name="hasCompletedSalesOrClient" />
            <Check label={tx("Projected economics meets the limit", "Projected economics meets the limit", "Projected economics проходит порог")} name="economicsPasses" />
            <Check label={tx("Has a blocking legal/logistics risk", "Has a blocking legal/logistics risk", "Есть блокирующий legal/logistics risk")} name="hasLegalRisk" />
            <Check label={tx("Scarcity proven (lifts override)", "Scarcity proven (lifts override)", "Доказан дефицит (снимает override)")} name="provenScarcity" />
            <Check label={tx("Complex cross-border deal", "Complex cross-border deal", "Сложная трансграничная сделка")} name="crossBorderComplexity" />
          </div>
        </Section>

        <details className="border border-rr-hair rounded-lg p-4">
          <summary className="text-xs uppercase tracking-widest text-rr-accent cursor-pointer">
            {tx("+ Application / Raffle (if it applies)", "+ Application / Raffle (if it applies)", "+ Application / Raffle (если применимо)")}
          </summary>
          <div className="pt-3 space-y-2">
            <Check label={tx("This is an application/raffle scenario", "This is an application/raffle scenario", "Это application/raffle сценарий")} name="isApplicationScenario" />
            <div className="grid grid-cols-2 gap-2">
              <Check label={tx("Application open", "Application open", "Application открыт")} name="applicationOpen" />
              <Check label={tx("Closing time known", "Closing time known", "Closing time известен")} name="closingTimeKnown" />
              <Check label={tx("Rules known", "Rules known", "Правила известны")} name="rulesKnown" />
              <Check label={tx("Auto-charge disclosed", "Auto-charge disclosed", "Auto-charge раскрыт")} name="autoChargeDisclosed" />
              <Check label={tx("Eligibility known", "Eligibility known", "Eligibility известна")} name="eligibilityKnown" />
              <Check label={tx("User understands what a win means", "User understands what a win means", "Пользователь понимает исход выигрыша")} name="userUnderstandsWinOutcome" />
            </div>
          </div>
        </details>

        <details className="border border-rr-hair rounded-lg p-4">
          <summary className="text-xs uppercase tracking-widest text-rr-accent cursor-pointer">
            {tx("+ Event time / Prepare", "+ Event time / Prepare", "+ Время события / Prepare")}
          </summary>
          <div className="pt-3 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label={tx("Start (if known)", "Start (if known)", "Старт (если известен)")} name="startAt" type="datetime-local" />
              <Select
                label={tx("Time precision", "Time precision", "Точность времени")}
                name="timePrecision"
                defaultValue="tba"
                options={[
                  { value: "exact", label: tx("exact — officially confirmed", "exact — officially confirmed", "exact — подтверждено официально") },
                  { value: "date_only", label: tx("date_only — date only", "date_only — date only", "date_only — только дата") },
                  { value: "tba", label: tx("tba — time not confirmed", "tba — time not confirmed", "tba — время не подтверждено") },
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Check label={tx("First generation in category (TBA exception)", "First generation in category (TBA exception)", "Первое поколение категории (искл. для TBA)")} name="isFirstGenTech" />
              <Check label={tx("Launch URL known", "Launch URL known", "URL запуска известен")} name="launchUrlKnown" />
              <Check label={tx("Preparation steps set", "Preparation steps set", "Подготовительные действия сформированы")} name="preparationActionsFormed" />
            </div>
          </div>
        </details>

        <details className="border border-rr-hair rounded-lg p-4">
          <summary className="text-xs uppercase tracking-widest text-rr-accent cursor-pointer">
            + Client First / Source Now
          </summary>
          <div className="pt-3 space-y-2">
            <Check label={tx("This is a client scenario (buyer request)", "This is a client scenario (buyer request)", "Это client-сценарий (buyer request)")} name="isClientScenario" />
            <div className="grid grid-cols-2 gap-2">
              <Check label={tx("Has a buyer request", "Has a buyer request", "Есть buyer request")} name="hasBuyerRequest" />
              <Check label={tx("Variant/size/color saved", "Variant/size/color saved", "Вариант/размер/цвет сохранены")} name="variantDetailsSaved" />
              <Check label={tx("Deadline saved", "Deadline saved", "Deadline сохранён")} name="deadlineSaved" />
              <Check label={tx("Customer ceiling saved", "Customer ceiling saved", "Customer ceiling сохранён")} name="customerCeilingSaved" />
            </div>
          </div>
        </details>

        <Section title={tx("Score (0-100) and fallback", "Score (0-100) and fallback", "Score (0-100) и fallback")}>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Demand" name="scoreDemand" type="number" defaultValue="50" />
            <Field label="Scarcity" name="scoreScarcity" type="number" defaultValue="50" />
            <Field label="Margin" name="scoreMargin" type="number" defaultValue="50" />
            <Field label="Access" name="scoreAccess" type="number" defaultValue="50" />
            <Field label="Logistics" name="scoreLogistics" type="number" defaultValue="50" />
            <Field label="User fit" name="scoreUserFit" type="number" defaultValue="50" />
          </div>
          <Select
            label={tx("Fallback hint (if no gate passes)", "Fallback hint (if no gate passes)", "Fallback hint (если ни один gate не пройден)")}
            name="fallbackHint"
            defaultValue="low_interest"
            options={[
              { value: "restock_candidate", label: "restock_candidate → WATCH_RESTOCK" },
              { value: "local_clearance_unconfirmed", label: "local_clearance_unconfirmed → VERIFY_IN_STORE" },
              { value: "insufficient_evidence", label: "insufficient_evidence → VERIFY" },
              { value: "low_interest", label: tx("low_interest → WATCH / SKIP by score", "low_interest → WATCH / SKIP by score", "low_interest → WATCH / SKIP по score") },
            ]}
          />
        </Section>

        <button
          type="submit"
          className="w-full bg-rr-accent hover:bg-rr-accent-hi text-rr-bg font-medium rounded px-4 py-3 text-sm tracking-wide transition-colors"
        >
          {tx("Run through the decision engine", "Run through the decision engine", "Прогнать через decision engine")}
        </button>
      </form>
    </div>
  );
}
