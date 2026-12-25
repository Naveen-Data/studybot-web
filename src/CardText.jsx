import { createContext, useContext } from 'react'
import Markdown, { defaultUrlTransform } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import CardImage from './CardImage.jsx'
import { imageId, markdownMarker } from './cardMarkup.js'

const CardImages = createContext([])

function InlineImage({ src }) {
  const images = useContext(CardImages)
  const image = images.find((item) => String(item.id) === imageId(src))
  return image ? <CardImage image={image} as="span" /> : null
}

const components = { img: InlineImage }

function transformUrl(url, key) {
  return key === 'src' && imageId(url) ? url : defaultUrlTransform(url)
}

export default function CardText({ text, images, className }) {
  const formatted = text?.startsWith(markdownMarker)
  const markdown = formatted ? text.slice(markdownMarker.length) : ''
  const inlineIds = new Set([...markdown.matchAll(/!\[Card image\]\(studybot-image:(\d+)\)/g)].map((match) => match[1]))

  return (
    <>
      <div className={formatted ? `${className} markdown card-markdown` : className}>
        {formatted ? (
          <CardImages.Provider value={images}>
            <Markdown skipHtml remarkPlugins={[remarkGfm]} urlTransform={transformUrl} components={components}>
              {markdown}
            </Markdown>
          </CardImages.Provider>
        ) : text}
      </div>
      {images.filter((image) => !inlineIds.has(String(image.id))).map((image) =>
        <CardImage key={image.id || image.url} image={image} />)}
    </>
  )
}
