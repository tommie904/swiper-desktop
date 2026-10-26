// .NB = max N bytes, keeps long/cjk names under the 255 byte limit
const YTDLPTitleFormats = {
    NORMAL: '%(channel).60B - %(title).150B.%(ext)s',
    NERDY:'[%(media_type)s] [%(upload_date)s] [%(id)s] [%(uploader_id).40B] [%(duration_string)s] %(fulltitle).120B.%(ext)s',
    PRETTY:'[%(id)s] %(channel).60B - %(title).140B.%(ext)s',
    SHORTENED:'%(id)s.%(ext)s',
  }

  const TitleFormatMapping = {
    'normal': YTDLPTitleFormats.NORMAL,
    'nerdy': YTDLPTitleFormats.NERDY,
    'pretty': YTDLPTitleFormats.PRETTY,
    'shortened': YTDLPTitleFormats.SHORTENED,
  }

  module.exports = {YTDLPTitleFormats, TitleFormatMapping}