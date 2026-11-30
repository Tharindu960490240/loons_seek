"use client";
import Link from "next/link";
import {
  Box,
  Button,
  Card,
  CardActionArea,
  Chip,
  Container,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import ArrowForward from "@mui/icons-material/ArrowForward";
import WhatsApp from "@mui/icons-material/WhatsApp";
import Sms from "@mui/icons-material/SmsOutlined";
import NotificationsActive from "@mui/icons-material/NotificationsActiveOutlined";
import Verified from "@mui/icons-material/Verified";
import Campaign from "@mui/icons-material/CampaignOutlined";
import TranslateRounded from "@mui/icons-material/TranslateRounded";
import SearchBar from "@/components/SearchBar";
import JobCard from "@/components/JobCard";
import { CategoryIcon, CompanyAvatar } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import type { Category, Job } from "@/lib/api";

const POPULAR = [
  "Software Engineer",
  "Accountant",
  "Nurse",
  "Driver",
  "Hotel",
  "Marketing",
];

export default function HomeView({
  stats,
  categories,
  jobs,
  companies,
}: {
  stats: { jobs: number; companies: number; seekers: number } | null;
  categories: Category[];
  jobs: Job[];
  companies: {
    id: string;
    name: string;
    slug: string;
    logoUrl?: string;
    verified: boolean;
    industry?: string;
    jobCount: number;
  }[];
}) {
  const { t, catName } = useI18n();

  return (
    <>
      {/* Hero */}
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          background:
            "radial-gradient(900px 420px at 90% -10%, rgba(20,184,166,.18), transparent 60%), radial-gradient(800px 420px at -10% 110%, rgba(245,158,11,.14), transparent 60%), linear-gradient(180deg, #EFF6FF 0%, #F6F8FC 100%)",
          pt: { xs: 6, md: 10 },
          pb: { xs: 10, md: 14 },
          ".dark &": {
            background: "linear-gradient(180deg, #111A2E 0%, #0B1220 100%)",
          },
        }}
      >
        <Container maxWidth="lg" sx={{ position: "relative" }}>
          <Chip
            icon={<TranslateRounded />}
            label="English · සිංහල · தமிழ்"
            sx={{
              height: "auto", // MUI fixes chips at 32px tall; without this the padding gets squashed
              p: "10px",
              borderRadius: "999px", // keeps the pill shape now it's taller
              "& .MuiChip-label": { px: "6px" },
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              mb: 3,
              fontWeight: 600,
              "& .MuiChip-icon": { color: "primary.main" },
            }}
          />
          <Typography
            variant="h2"
            component="h1"
            sx={{
              fontSize: { xs: "2rem", sm: "2.6rem", md: "3.6rem" },
              maxWidth: 780,
              lineHeight: 1.15,
              ":lang(ta) &, :lang(si) &": {
                fontSize: { xs: "1.7rem", sm: "2.3rem", md: "3.2rem" },
              },
            }}
          >
            {t("home.title")}
          </Typography>
          <Typography
            color="text.secondary"
            sx={{
              mt: 2,
              mb: 4,
              fontSize: { xs: "1.05rem", md: "1.25rem" },
              maxWidth: 640,
            }}
          >
            {t("home.subtitle")}
          </Typography>
          <Box sx={{ maxWidth: 900 }}>
            <SearchBar elevated />
          </Box>
          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 3, flexWrap: "wrap", rowGap: 1 }}
          >
            {POPULAR.map((p) => (
              <Chip
                key={p}
                label={p}
                component={Link}
                href={`/jobs?q=${encodeURIComponent(p)}`}
                clickable
                variant="outlined"
                sx={{
                  bgcolor: "background.paper",
                  "&:hover": {
                    borderColor: "primary.main",
                    color: "primary.main",
                  },
                }}
              />
            ))}
          </Stack>
        </Container>
      </Box>

      {/* Stats */}
      <Container
        maxWidth="lg"
        sx={{ mt: { xs: -6, md: -8 }, position: "relative" }}
      >
        <Paper
          sx={{
            p: { xs: 2.5, md: 3 },
            boxShadow: "0 20px 50px -25px rgba(15,23,42,.25)",
          }}
        >
          <Grid container spacing={2} sx={{ textAlign: "center" }}>
            {[
              [stats?.jobs ?? 0, t("stats.jobs")],
              [stats?.companies ?? 0, t("stats.companies")],
              [stats?.seekers ?? 0, t("stats.seekers")],
            ].map(([n, label]) => (
              <Grid key={label as string} size={4}>
                <Typography variant="h4" color="primary" fontWeight={800}>
                  {Number(n).toLocaleString()}+
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {label}
                </Typography>
              </Grid>
            ))}
          </Grid>
        </Paper>
      </Container>

      {/* Categories */}
      <Container maxWidth="lg" sx={{ mt: { xs: 6, md: 8 } }}>
        <Typography variant="h4" component="h2" sx={{ mb: 3 }}>
          {t("home.categories")}
        </Typography>
        <Grid container spacing={2}>
          {categories.map((c) => (
            <Grid key={c.id} size={{ xs: 6, sm: 4, md: 3 }}>
              <Card
                sx={{
                  height: "100%",
                  "&:hover": {
                    borderColor: "primary.main",
                    transform: "translateY(-2px)",
                  },
                }}
              >
                <CardActionArea
                  component={Link}
                  href={`/jobs?category=${c.slug}`}
                  sx={{ p: 2.5, height: "100%" }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: "12px",
                      display: "grid",
                      placeItems: "center",
                      bgcolor: "rgba(37,99,235,.08)",
                      color: "primary.main",
                      mb: 1.5,
                    }}
                  >
                    <CategoryIcon name={c.icon} />
                  </Box>
                  <Typography fontWeight={700} sx={{ lineHeight: 1.3 }}>
                    {catName(c)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {c.jobCount ?? 0} jobs
                  </Typography>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Latest / featured jobs */}
      <Container maxWidth="lg" sx={{ mt: { xs: 6, md: 8 } }}>
        <Stack
          direction="row"
          sx={{
            mb: 3,
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          <Typography variant="h4" component="h2">
            {t("home.featured")}
          </Typography>
          <Button
            component={Link}
            href="/jobs"
            endIcon={<ArrowForward />}
            sx={{ maxWidth: "100%" }}
          >
            {t("home.viewAll")}
          </Button>
        </Stack>
        <Grid container spacing={2}>
          {jobs.map((j) => (
            <Grid key={j.id} size={{ xs: 12, md: 6 }}>
              <JobCard job={j} />
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Alerts CTA */}
      <Container maxWidth="lg" sx={{ mt: { xs: 6, md: 8 } }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper
              sx={{
                p: { xs: 3, md: 4 },
                height: "100%",
                background: "linear-gradient(135deg, #0D9488 0%, #14B8A6 100%)",
                color: "#fff",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                <WhatsApp /> <Sms /> <NotificationsActive />
              </Stack>
              <Typography variant="h5" fontWeight={800}>
                {t("home.alertsTitle")}
              </Typography>
              <Typography sx={{ mt: 1, mb: 3, opacity: 0.9 }}>
                {t("home.alertsText")}
              </Typography>
              <Button
                component={Link}
                href="/dashboard/alerts"
                variant="contained"
                sx={{
                  bgcolor: "#fff",
                  color: "#0F766E",
                  "&:hover": { bgcolor: "#F0FDFA" },
                }}
              >
                {t("alerts.new")}
              </Button>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper
              sx={{
                p: { xs: 3, md: 4 },
                height: "100%",
                background: "linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)",
                color: "#fff",
              }}
            >
              <Campaign sx={{ mb: 2, color: "#FCD34D" }} />
              <Typography variant="h5" fontWeight={800}>
                {t("home.employerTitle")}
              </Typography>
              <Typography sx={{ mt: 1, mb: 3, opacity: 0.9 }}>
                {t("home.employerText")}
              </Typography>
              <Button
                component={Link}
                href="/register?role=EMPLOYER"
                variant="contained"
                color="secondary"
              >
                {t("nav.postJob")}
              </Button>
            </Paper>
          </Grid>
        </Grid>
      </Container>

      {/* Companies */}
      {companies.length > 0 && (
        <Container maxWidth="lg" sx={{ mt: { xs: 6, md: 8 } }}>
          <Typography variant="h4" component="h2" sx={{ mb: 3 }}>
            {t("home.companies")}
          </Typography>
          <Grid container spacing={2}>
            {companies.slice(0, 8).map((c) => (
              <Grid key={c.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <Card sx={{ "&:hover": { borderColor: "primary.main" } }}>
                  <CardActionArea
                    component={Link}
                    href={`/companies/${c.slug}`}
                    sx={{
                      p: 2.5,
                      display: "flex",
                      gap: 2,
                      justifyContent: "flex-start",
                    }}
                  >
                    <CompanyAvatar company={c} size={48} />
                    <Box sx={{ minWidth: 0 }}>
                      <Stack
                        direction="row"
                        spacing={0.5}
                        sx={{ alignItems: "center" }}
                      >
                        <Typography fontWeight={700} noWrap>
                          {c.name}
                        </Typography>
                        {c.verified && (
                          <Verified sx={{ fontSize: 16, color: "info.main" }} />
                        )}
                      </Stack>
                      <Typography
                        variant="body2"
                        color="primary"
                        fontWeight={600}
                      >
                        {c.jobCount} open jobs
                      </Typography>
                    </Box>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      )}
    </>
  );
}
