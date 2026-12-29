#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

@interface RCT_EXTERN_MODULE(ParaPoLocation, RCTEventEmitter)
RCT_EXTERN_METHOD(start:(NSString *)token)
RCT_EXTERN_METHOD(stop:(NSString *)token)
@end
