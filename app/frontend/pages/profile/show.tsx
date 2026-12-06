import { useForm, usePage } from "@inertiajs/react";
import { useState } from "react";

import Avatar from "../../components/avatar";
import Field, { FormError } from "../../components/field";
import Layout, { PageHeader } from "../../components/layout";
import { TmdbAttribution } from "../../components/media-details";
import StreamingServiceLogo from "../../components/streaming-service-logo";

export type StreamingServiceOption = {
  id: number;
  name: string;
};

export default function Profile({
  services = [],
  selected_service_ids: selectedServiceIds = [],
  return_to: returnTo,
}: {
  services?: StreamingServiceOption[];
  selected_service_ids?: number[];
  return_to?: string | null;
}) {
  const { auth } = usePage().props;
  const form = useForm({
    display_name: auth.user?.display_name ?? "",
    ...(returnTo ? { return_to: returnTo } : {}),
  });
  const servicesForm = useForm({
    streaming_services: true,
    provider_ids: selectedServiceIds,
    ...(returnTo ? { return_to: returnTo } : {}),
  });
  const [savedServiceIds, setSavedServiceIds] = useState(selectedServiceIds);
  const selectedCount = servicesForm.data.provider_ids.length;
  const servicesChanged =
    selectedCount !== savedServiceIds.length ||
    servicesForm.data.provider_ids.some((id) => !savedServiceIds.includes(id));

  function toggleService(id: number) {
    const selected = servicesForm.data.provider_ids;
    servicesForm.setData(
      "provider_ids",
      selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id],
    );
  }

  const profileCard = (
    <section className="card" aria-label="Your profile">
      <div className="profile-summary">
        <Avatar name={auth.user?.display_name ?? ""} size="lg" />
        <div>
          <h2>{auth.user?.display_name}</h2>
          <p className="meta">{auth.user?.email}</p>
        </div>
      </div>
      <form
        className="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          form.patch("/profile", { preserveScroll: true });
        }}
      >
        <FormError errors={form.errors} />
        <Field
          label="Display name"
          name="display_name"
          autoComplete="nickname"
          required
          maxLength={50}
          value={form.data.display_name}
          onChange={(event) => form.setData("display_name", event.target.value)}
          error={form.errors.display_name}
        />
        <div className="row">
          <button className="btn btn-primary" type="submit" disabled={form.processing}>
            {form.processing ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  );

  return (
    <Layout title={returnTo ? "Your services" : "My profile"} section="profile" narrow>
      <PageHeader
        title={returnTo ? "Your services" : "Profile"}
        back={returnTo ? { href: returnTo, label: "Back to group" } : undefined}
      />
      {!returnTo && profileCard}
      {services.length > 0 && (
        <section className="card" aria-labelledby="streaming-services-heading">
          <h2 id="streaming-services-heading">Streaming services you pay for</h2>
          <p className="meta" id="streaming-services-help">
            Choose your subscriptions to find titles everyone can watch. These apply to every group
            you belong to. Availability is for the US and includes free and ad-supported options.
          </p>
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!servicesChanged || servicesForm.processing) return;

              const submittedIds = [...servicesForm.data.provider_ids];
              servicesForm.patch("/profile", {
                preserveScroll: returnTo ? "errors" : true,
                onSuccess: () => {
                  setSavedServiceIds(submittedIds);
                  servicesForm.setDefaults("provider_ids", submittedIds);
                },
              });
            }}
          >
            <fieldset
              className="service-choices"
              aria-describedby="streaming-services-help"
              disabled={servicesForm.processing}
            >
              <legend className="visually-hidden">Streaming services you pay for</legend>
              {services.map((service) => (
                <label
                  key={service.id}
                  data-selected={servicesForm.data.provider_ids.includes(service.id)}
                >
                  <input
                    type="checkbox"
                    name="provider_ids"
                    value={service.id}
                    checked={servicesForm.data.provider_ids.includes(service.id)}
                    onChange={() => toggleService(service.id)}
                  />
                  <StreamingServiceLogo name={service.name} />
                  <span>{service.name}</span>
                </label>
              ))}
            </fieldset>
            <div className="service-selection-summary">
              <span className="meta">
                {selectedCount} {selectedCount === 1 ? "service" : "services"} selected
              </span>
              <output className="meta">
                {servicesForm.processing
                  ? "Saving your services…"
                  : servicesChanged
                    ? "Unsaved changes"
                    : servicesForm.wasSuccessful
                      ? "Services saved"
                      : "All changes saved"}
              </output>
            </div>
            {selectedCount === 0 && (
              <p className="meta">
                With no subscriptions selected, only free and ad-supported titles can match for you.
              </p>
            )}
            {Object.entries(servicesForm.errors).map(([field, messages]) =>
              Array.isArray(messages) && messages.length > 0 ? (
                <p key={field} className="field-error" role="alert">
                  {messages.join(". ")}
                </p>
              ) : null,
            )}
            <div className="row service-selection-actions">
              <button
                className="btn btn-primary"
                type="submit"
                disabled={!servicesChanged || servicesForm.processing}
              >
                {servicesForm.processing
                  ? "Saving…"
                  : returnTo
                    ? "Save and return"
                    : "Save services"}
              </button>
            </div>
          </form>
        </section>
      )}
      {returnTo && profileCard}
      <TmdbAttribution />
    </Layout>
  );
}
