import { MotionConfig } from 'motion/react'

import { getLocalizedPath, type WebLocale } from '../../lib/i18n'
import { LANDING_COPY } from '../../lib/landing-copy'
import { FeatureRow, FigureFrame } from './feature-row'
import { OfflineFigure } from './offline-figure'
import { OrganizeFigure } from './organize-figure'
import { ReviewFigure } from './review-figure'

interface FeatureShowcaseProps {
  locale?: WebLocale
}

export function FeatureShowcase({ locale = 'en' }: FeatureShowcaseProps) {
  const copy = LANDING_COPY[locale].showcase

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="features"
        aria-labelledby="features-heading"
        className="border-b border-border"
      >
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28 lg:pb-16">
          <div className="max-w-2xl">
            <h2
              id="features-heading"
              className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
            >
              {copy.heading}
            </h2>
            <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">
              {copy.body}
            </p>
          </div>

          <div className="mt-12 space-y-12 sm:mt-16 sm:space-y-16 lg:mt-10 lg:space-y-0">
            <FeatureRow
              id="offline"
              title={copy.offline.title}
              figureSide="right"
              figure={
                <FigureFrame label={copy.offline.figureLabel}>
                  <OfflineFigure locale={locale} />
                </FigureFrame>
              }
              facts={copy.offline.facts}
              docHref={getLocalizedPath(
                '/docs/guides/transcription-models-and-languages/',
                locale,
              )}
              docLabel={copy.offline.docLabel}
            >
              {copy.offline.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </FeatureRow>

            <FeatureRow
              id="organize"
              title={copy.organize.title}
              figureSide="left"
              figure={
                <FigureFrame label={copy.organize.figureLabel}>
                  <OrganizeFigure locale={locale} />
                </FigureFrame>
              }
              facts={copy.organize.facts}
              docHref={getLocalizedPath(
                '/docs/guides/projects-and-folders/',
                locale,
              )}
              docLabel={copy.organize.docLabel}
            >
              {copy.organize.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </FeatureRow>

            <FeatureRow
              id="review"
              title={copy.review.title}
              figureSide="right"
              figure={
                <FigureFrame label={copy.review.figureLabel}>
                  <ReviewFigure locale={locale} />
                </FigureFrame>
              }
              facts={copy.review.facts}
              docHref={getLocalizedPath(
                '/docs/guides/reviewing-and-editing-transcripts/',
                locale,
              )}
              docLabel={copy.review.docLabel}
            >
              {copy.review.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </FeatureRow>
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
