import Link from "next/link";
import { Box, Button, Group, Text, Title } from "@mantine/core";
import { ArrowRight } from "lucide-react";

export interface BannerLink {
  href: string;
  label: string;
}

/** Brand banner at the top of a dashboard. `links` should only point at pages the viewer can open. */
export function WelcomeBanner({ title, subtitle, links }: { title: string; subtitle: string; links: BannerLink[] }) {
  const today = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <Box
      component="section"
      className="app-bg-brand"
      p={{ base: "lg", sm: 32 }}
      style={{ position: "relative", overflow: "hidden", borderRadius: "var(--mantine-radius-xl)", boxShadow: "var(--shadow-lift)" }}
    >
      <div className="app-bg-dots" aria-hidden />
      <Group justify="space-between" align="center" gap="lg" style={{ position: "relative" }}>
        <Box>
          <Text size="sm" fw={500} c="teal.2">
            {today}
          </Text>
          <Title order={1} c="white" mt={4}>
            {title}
          </Title>
          <Text size="sm" c="brand.1" mt={6}>
            {subtitle}
          </Text>
        </Box>
        {links.length > 0 ? (
          <Group gap="sm">
            {links.map((link, index) => (
              <Button
                key={link.href}
                component={Link}
                href={link.href}
                size="md"
                fz="sm"
                variant={index === 0 ? "filled" : "default"}
                rightSection={index === 0 ? <ArrowRight size={16} /> : undefined}
                className={index === 0 ? "app-banner-primary" : "app-banner-secondary"}
              >
                {link.label}
              </Button>
            ))}
          </Group>
        ) : null}
      </Group>
    </Box>
  );
}
