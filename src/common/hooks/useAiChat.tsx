import { useAppSelector } from '@src/store'
import { ModelType } from '@src/common/const'

export default () => {
  const modelType = useAppSelector((state) => state.aiChat.modelType)
  const htmlContent = useAppSelector((state) => state.aiChat.htmlContent)
  const forcePageSummary = useAppSelector(
    (state) => state.aiChat.forcePageSummary
  )

  return {
    modelType,
    modelTypeLabel:
      Object.values(ModelType).find((item) => item.value === modelType)
        ?.label || '',
    isGeneral: modelType === ModelType.general.value,
    isPagesummary: modelType === ModelType.pagesummary.value,
    isTranslate: modelType === ModelType.translate.value,
    htmlContent,
    forcePageSummary,
  }
}
