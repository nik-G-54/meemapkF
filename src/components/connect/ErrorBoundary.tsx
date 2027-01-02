import React from 'react';
import {View,Text,StyleSheet} from 'react-native';
import {Button} from './ui';
import {colors} from '../../connect/theme';
import {recordDiagnostic} from '../../connect/diagnostics';
export class ErrorBoundary extends React.Component<React.PropsWithChildren,{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){recordDiagnostic('render_failure');}
  render(){
    if(this.state.failed)return <View style={styles.container}><Text accessibilityRole="alert" style={styles.title}>Something went wrong</Text><Text style={styles.body}>Try opening this screen again. If the problem continues, restart the app.</Text><Button title="Try again" onPress={()=>this.setState({failed:false})}/></View>;
    return this.props.children;
  }
}
const styles=StyleSheet.create({container:{flex:1,justifyContent:'center',padding:24,gap:16,backgroundColor:colors.bg},title:{fontSize:25,fontWeight:'700',color:colors.ink},body:{fontSize:16,color:colors.ink}});
