import Svg, { Path } from 'react-native-svg'
import { useMobileColors } from '../../theme/use-mobile-color-scheme'
import { OCTOTEK_LOGO_PATH } from './octotek-logo-path'

type Props = {
  size?: number
  color?: string
}

// OctoTEK: upstream's name is kept so every caller shows the octopus without changes.
export function OrcaLogo({ size = 24, color: colorProp }: Props) {
  const colors = useMobileColors()
  const color = colorProp ?? colors.textPrimary
  const width = (size * 470) / 600
  return (
    <Svg width={width} height={size} viewBox="0 0 470 600">
      <Path fill={color} fillRule="evenodd" d={OCTOTEK_LOGO_PATH} />
    </Svg>
  )
}
